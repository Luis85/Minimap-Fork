import { pullRequestsWithContract } from '../../../../shared/plugins/pull-requests/contract'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { Connection } from '../../../ports/connection'
import type { Autopilot } from '../../../autopilot'
import { createPullRequests, ensurePersonal, type PrParts } from '../../../pull-requests'
import { packageTickets, type PackageSources } from '../../routes/package-sources'
import { defineMainPlugin } from '../define'

type Parts = PrParts &
  PackageSources & {
    autopilot: Pick<Autopilot, 'touch'>
    registry: Pick<WindowRegistry, 'environmentOf'>
  }

export const pullRequestsMain = defineMainPlugin(pullRequestsWithContract, {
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
