/**
 * Die Fähigkeit `pull-request-view` (remote-control/12): offene Pull Requests zum Lesen. Die Liste kommt aus dem Stand
 * auf dem Rechner, erst `read` fragt die Plattform.
 */
import { agentView } from '../../../ports/data-folder'
import type { ImplOf } from '../../../../shared/capabilities'
import type { AbsolutePath } from '../../../../shared/brands'
import type { PrInspection, PrReason } from '../../../../shared/pull-requests'
import { glanceOf, MAX_TICKETS, prTickets, viewOf, type createPullRequests, type PrParts } from '../../../pull-requests'
import { workflowConfigOf } from '../../../workflow'
import type { PackageSources } from '../../routes/package-sources'

type Service = Pick<ReturnType<typeof createPullRequests>, 'readingFor' | 'checkOutcome'>
/** Zu so vielen Checks geht die Ausgabe mit. */
const MAX_OUTCOMES = 20
type Parts = Pick<PrParts, 'git' | 'files'> &
  Pick<PackageSources, 'boardConfig'> & { workContexts: Pick<PrParts['workContexts'], 'projectId'> }

const refusal = (reason: PrReason | 'outside-scope') =>
  ({ reason: reason === 'busy' ? 'busy' : 'unavailable' }) as const

export function pullRequestViews(parts: Parts, service: Service): ImplOf<'pull-request-view', 'main'> {
  const viewer = { kind: 'device' } as const
  const files = agentView(parts.files, viewer)
  /** Die Läufe hinter den Checks des Projekts; was sich nicht lesen lässt, fehlt. */
  async function outcomesOf(root: AbsolutePath, id: string, inspection: PrInspection | undefined) {
    const runs = (inspection?.projectChecks ?? []).flatMap(({ run }) => run ?? []).slice(0, MAX_OUTCOMES)
    const read = await Promise.all(runs.map(async (run) => [run, await service.checkOutcome(root, id, run)] as const))
    return new Map(read.flatMap(([run, answer]) => ('value' in answer ? [[run, answer.value] as const] : [])))
  }

  return {
    async list({ root }) {
      const [project, listed] = await Promise.all([
        parts.workContexts.projectId(root),
        service.readingFor(root, viewer).list()
      ])
      if (!('value' in project)) return refusal('unavailable')
      if ('reason' in listed) return refusal(listed.reason)
      const { items, login, syncedAt } = listed.value
      const open = items.filter((pr) => !pr.closed && !pr.merged)
      return { value: { project: project.value, items: open.map((pr) => glanceOf(pr, login)), syncedAt } }
    },
    async read({ root, id, signal }) {
      if (signal.aborted) return refusal('unavailable')
      const listed = await service.readingFor(root, viewer).list()
      if (signal.aborted) return refusal('unavailable')
      if ('reason' in listed) return refusal(listed.reason)
      const pr = listed.value.items.find((item) => item.id === id)
      if (!pr) return { reason: 'missing' }
      const [tickets, config, inspection] = await Promise.all([
        prTickets({ ...parts, files }, root, pr, pr.tickets.slice(0, MAX_TICKETS)),
        workflowConfigOf(parts, root),
        service.readingFor(root, viewer).inspect(id, false, signal)
      ])
      if (signal.aborted || ('reason' in inspection && inspection.reason === 'outside-scope'))
        return refusal('unavailable')
      const outcomes = await outcomesOf(root, id, 'value' in inspection ? inspection.value : undefined)
      if (signal.aborted) return refusal('unavailable')
      const view = viewOf(pr, tickets, config, inspection, outcomes)
      return { value: { glance: glanceOf(pr, listed.value.login), view } }
    }
  }
}
