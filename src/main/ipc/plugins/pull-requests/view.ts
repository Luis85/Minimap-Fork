/**
 * Die Fähigkeit `pull-request-view` (remote-control/12): offene Pull Requests zum Lesen. Die Liste kommt aus dem Stand
 * auf dem Rechner; GitHub fragen nur `read` und `refresh`.
 */
import type { ImplOf } from '../../../../shared/capabilities'
import type { AbsolutePath } from '../../../../shared/brands'
import type { PrReason, PullRequest } from '../../../../shared/pull-requests'
import { glanceOf, MAX_TICKETS, prTickets, viewOf, type createPullRequests, type PrParts } from '../../../pull-requests'
import { workflowConfigOf } from '../../../workflow'
import type { PackageSources } from '../../routes/package-sources'

type Service = Pick<ReturnType<typeof createPullRequests>, 'list' | 'inspect' | 'refresh' | 'syncProblem' | 'ticketsAt'>
type Parts = Pick<PrParts, 'git' | 'files'> &
  Pick<PackageSources, 'boardConfig'> & { workContexts: Pick<PrParts['workContexts'], 'projectId'> }

const refusal = (reason: PrReason) => ({ reason: reason === 'busy' ? 'busy' : 'unavailable' }) as const

export function pullRequestViews(parts: Parts, service: Service): ImplOf<'pull-request-view', 'main'> {
  /** Vom Commit auf GitHub, sonst aus der Arbeitskopie: Gebaut wird vielleicht auf einem anderen Rechner. */
  async function ticketsOf(root: AbsolutePath, project: string, pr: PullRequest) {
    const published = service.ticketsAt(project, pr)
    return published?.length ? published : prTickets(parts, root, pr, pr.tickets.slice(0, MAX_TICKETS))
  }
  return {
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
      const open = items.filter((pr) => !pr.closed && !pr.merged)
      const glances = await Promise.all(
        open.map(async (pr) => glanceOf(pr, await ticketsOf(root, project.value, pr), config))
      )
      return { value: { project: project.value, items: glances, syncedAt, ...(problem && { problem }) } }
    },
    async refresh({ root }) {
      const done = await service.refresh(root)
      return 'reason' in done ? refusal(done.reason) : { value: {} }
    },
    async read({ root, id }) {
      const [project, listed] = await Promise.all([parts.workContexts.projectId(root), service.list(root)])
      if (!('value' in project)) return refusal('unavailable')
      if ('reason' in listed) return refusal(listed.reason)
      const pr = listed.value.items.find((item) => item.id === id)
      if (!pr) return { reason: 'missing' }
      const [tickets, config, inspection] = await Promise.all([
        ticketsOf(root, project.value, pr),
        workflowConfigOf(parts, root),
        service.inspect(root, id)
      ])
      return { value: { glance: glanceOf(pr, tickets, config), view: viewOf(pr, tickets, config, inspection) } }
    }
  }
}
