import { pullRequestsPlugin } from '../../../../shared/plugins/pull-requests'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { Connection } from '../../../ports/connection'
import type { Autopilot } from '../../../autopilot'
import { createPullRequests, ensurePersonal, type PrParts } from '../../../pull-requests'
import type { AbsolutePath } from '../../../../shared/brands'
import type { WorkContexts } from '../../../work-contexts'
import type { BoardConfig } from '../../../ports/board-config'
import { workflowConfigOf, type Board } from '../../../workflow'
import { defineMainPlugin } from '../define'

interface Parts extends PrParts {
  board: Pick<Board, 'read'>
  boardConfig: BoardConfig
  workContexts: PrParts['workContexts'] & Pick<WorkContexts, 'links'>
  autopilot: Pick<Autopilot, 'touch'>
  registry: Pick<WindowRegistry, 'environmentOf'>
}

/** Die Freigabe stammt nur aus der Schnittmenge der Paketverweise und des tatsächlich gelesenen Boards. */
async function packageTickets(parts: Parts, root: AbsolutePath, target: AbsolutePath, id: string) {
  const context = await parts.workContexts.as({ kind: 'user' }).read(root, id)
  if (!('value' in context) || context.value.purpose !== 'package' || context.value.state !== 'active') return
  const assigned = await parts.workContexts.assignments(root)
  if (!('value' in assigned)) return
  if (!assigned.value.some((row) => row.contextId === id && row.path === target && row.status === 'present')) return
  return readTickets(parts, root, id)
}
async function readTickets(parts: Parts, root: AbsolutePath, id: string) {
  const config = await workflowConfigOf(parts, root)
  const board = await parts.board.read(root, config.root)
  if (board.problem) return
  const links = await parts.workContexts.links(root, id)
  if (!('value' in links)) return
  const current = new Set(
    links.value
      .filter((link) => link.kind === 'ticket' && link.here && link.status === 'current')
      .map((link) => link.ref)
  )
  return new Map<string, string>(board.tickets.filter((t) => current.has(t.path)).map((t) => [t.path, t.hash]))
}

export const pullRequestsMain = defineMainPlugin(pullRequestsPlugin, {
  routes(router, parts: Parts) {
    const service = createPullRequests({
      ...parts,
      packageTickets: (root, target, id) => packageTickets(parts, root, target, id)
    })
    const root = (sender: Connection) => parts.registry.environmentOf(sender)?.path
    const absent = { reason: 'unavailable' } as const
    return {
      pullRequests: router.area(pullRequests, {
        personal: (_, sender) => {
          const path = root(sender)
          return path ? ensurePersonal(parts, path, service) : Promise.resolve(absent)
        },
        list: (_, sender) => {
          const path = root(sender)
          return path ? service.list(path) : Promise.resolve(absent)
        },
        inspect: ({ id }, sender) => {
          const path = root(sender)
          return path ? service.inspect(path, id) : Promise.resolve(absent)
        },
        create: (input, sender) => {
          const path = root(sender)
          return path ? service.create(path, input) : Promise.resolve(absent)
        },
        change: async ({ revision, action }, sender) => {
          const path = root(sender)
          if (!path) return absent
          const outcome = await service.change(path, revision, action)
          if ('value' in outcome && action.kind !== 'link-session') parts.autopilot.touch(path)
          return outcome
        }
      })
    }
  }
})
