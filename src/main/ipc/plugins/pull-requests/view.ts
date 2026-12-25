/**
 * Die Fähigkeiten `pull-request-view` (remote-control/12), offene Pull Requests zum Lesen, und `pull-request-handover`
 * (remote-control/23). Die Liste kommt aus dem Stand auf dem Rechner; GitHub fragen nur `read`, `refresh`, `hand` und
 * `asked`.
 */
import type { ImplOf } from '../../../../shared/capabilities'
import type { AbsolutePath } from '../../../../shared/brands'
import { handoverOf, mayHandOver } from '../../../../shared/pull-request-handover'
import type { PrReason, PullRequest } from '../../../../shared/pull-requests'
import {
  glanceOf,
  MAX_TICKETS,
  prTickets,
  questionIn,
  viewOf,
  type createPullRequests,
  type PrParts
} from '../../../pull-requests'
import { workflowConfigOf } from '../../../workflow'
import type { PackageSources } from '../../routes/package-sources'

type Service = Pick<
  ReturnType<typeof createPullRequests>,
  'list' | 'inspect' | 'refresh' | 'syncProblem' | 'isGone' | 'ticketsAt' | 'handOver'
>
type Parts = Pick<PrParts, 'git' | 'files'> &
  Pick<PackageSources, 'boardConfig'> & { workContexts: Pick<PrParts['workContexts'], 'projectId'> }

const refusal = (reason: PrReason) => ({ reason: reason === 'busy' ? 'busy' : 'unavailable' }) as const

export function pullRequestViews(
  parts: Parts,
  service: Service
): { view: ImplOf<'pull-request-view', 'main'>; handover: ImplOf<'pull-request-handover', 'main'> } {
  /** Vom Commit auf GitHub, sonst aus der Arbeitskopie: Gebaut wird vielleicht auf einem anderen Rechner. */
  async function ticketsOf(root: AbsolutePath, project: string, pr: PullRequest) {
    const published = service.ticketsAt(project, pr)
    return published?.length ? published : prTickets(parts, root, pr, pr.tickets.slice(0, MAX_TICKETS))
  }
  /** Der Pull Request `id` im Stand auf dem Rechner. */
  async function pick(
    root: AbsolutePath,
    id: string
  ): Promise<{ project: string; pr: PullRequest } | { reason: 'busy' | 'unavailable' | 'missing' }> {
    const [project, listed] = await Promise.all([parts.workContexts.projectId(root), service.list(root)])
    if (!('value' in project)) return refusal('unavailable')
    if ('reason' in listed) return refusal(listed.reason)
    const pr = listed.value.items.find((item) => item.id === id)
    return pr ? { project: project.value, pr } : { reason: 'missing' }
  }
  const view: ImplOf<'pull-request-view', 'main'> = {
    async list({ root }) {
      const [project, listed, config] = await Promise.all([
        parts.workContexts.projectId(root),
        service.list(root),
        workflowConfigOf(parts, root)
      ])
      if (!('value' in project)) return refusal('unavailable')
      if ('reason' in listed) return refusal(listed.reason)
      const { items, syncedAt } = listed.value
      const problem = service.syncProblem(project.value)
      const open = items.filter((pr) => !pr.closed && !pr.merged && !service.isGone(project.value, pr))
      const glances = await Promise.all(
        open.map(async (pr) => glanceOf(pr, await ticketsOf(root, project.value, pr), config))
      )
      return { value: { project: project.value, items: glances, syncedAt, ...(problem && { problem }) } }
    },
    async refresh({ root, now }) {
      const done = await service.refresh(root, now)
      return 'reason' in done ? refusal(done.reason) : { value: {} }
    },
    async read({ root, id }) {
      const found = await pick(root, id)
      if ('reason' in found) return found
      const { project, pr } = found
      const [tickets, config, inspection] = await Promise.all([
        ticketsOf(root, project, pr),
        workflowConfigOf(parts, root),
        service.inspect(root, id)
      ])
      return { value: { glance: glanceOf(pr, tickets, config), view: viewOf(pr, tickets, config, inspection) } }
    }
  }
  const handover: ImplOf<'pull-request-handover', 'main'> = {
    async hand({ root, id, move }) {
      const found = await pick(root, id)
      if ('reason' in found) return found
      const { project, pr } = found
      const { length } = await ticketsOf(root, project, pr)
      const done = await service.handOver(root, project, pr, { move, may: (fresh) => mayHandOver(fresh, length) })
      return 'reason' in done ? done : { value: true }
    },
    async asked({ root, id }) {
      const found = await pick(root, id)
      if ('reason' in found) return found
      const { project, pr } = found
      const [done, config] = await Promise.all([
        service.handOver(root, project, pr, { move: 'check', may: () => false }),
        workflowConfigOf(parts, root)
      ])
      if ('reason' in done) return done
      const { title, branch, github } = done.value
      if (!github || !branch) return { reason: 'github' }
      const handover = handoverOf(done.value) ?? null
      const asks = handover === 'question' && questionIn(await ticketsOf(root, project, done.value), config)
      return { value: { handover, question: asks || '', title, branch, number: github.number } }
    }
  }
  return { view, handover }
}
