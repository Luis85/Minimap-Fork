/** Eine Geräteoperation darf nur in ihrem geprüften Projekt lesen. Die Kennungen gelten für diese Freigabe. */
import type { RemoteArranged, RemoteArrangement, RemotePullAnswer, RemotePullList } from '../../shared/remote/pulls'
import type { DevicePulls, PullListWish, PullPart } from '../ports/device-pulls'
import type { RemotePulls } from '../ports/remote-control'
import type { RemoteRanked, RemoteRanking } from '../../shared/remote/ranking'
import type { BacklogFeatures } from '../ports/backlog-features'
import type { projectIds } from './phone-ids'
import type { remotePulls } from './pulls'
import type { pullSessionAccess } from './pull-sessions'

const nothing = (): RemotePullList => ({ rows: [], branches: [], projects: [] })

export function createPullBackend(
  pulls: ReturnType<typeof remotePulls>,
  pullSessions: ReturnType<typeof pullSessionAccess>,
  projects: ReturnType<typeof projectIds>,
  board: BacklogFeatures | undefined
): DevicePulls & Pick<RemotePulls, 'readAtOnce'> {
  function project(id: string) {
    const target = pulls.targetOf(id)
    return target && projects.idOf(target.root)
  }

  async function list(project: string, { past, features }: PullListWish = {}): Promise<RemotePullList> {
    const root = await projects.checked(project)
    if (!root) return nothing()
    const value = await (past === undefined
      ? pulls.listAt(root.path, root.name, features && { project })
      : pulls.pastAt(root.path, root.name, past))
    return (await projects.checked(project)) ? value : nothing()
  }

  async function inspect(project: string, id: string, signal: AbortSignal, part?: PullPart) {
    const root = await projects.checked(project)
    if (signal.aborted || !root || !pulls.available()) return
    const target = pulls.targetOf(id, root.path)
    if (!target) return
    const only = typeof part === 'object' ? part : undefined
    const [details, sessions, ticket] = await Promise.all([
      only || part === 'sessions' ? undefined : pulls.readAt(id, target, signal),
      only || part === 'details' ? undefined : pullSessions.listAt(id, target),
      only && pulls.ticketAt(target, only.ticket)
    ])
    if (signal.aborted || (!details && !sessions && !ticket)) return
    if (!(await projects.checked(project)) || !pulls.available() || !pulls.targetOf(id, root.path)) return
    // Die Kennung des Projekts braucht das Handy für Aufträge an seine Checks (checks/23).
    const known = details && 'view' in details ? { ...details, projectId: project } : details
    return { ...(known && { details: known }), ...(sessions && { sessions }), ...(ticket && { ticket }) }
  }

  /** Mit dem Projekt: Tickets verknüpfen geht so, bevor die Plattform antwortet (530). */
  async function readAtOnce(id: string): Promise<RemotePullAnswer | undefined> {
    const read = await pulls.readAtOnce(id)
    if (!read || !('view' in read)) return read
    const own = project(id)
    return own === undefined ? read : { ...read, projectId: own }
  }

  async function arrange(
    project: string,
    order: RemoteArrangement,
    authorized: () => boolean
  ): Promise<RemoteArranged> {
    const root = await projects.checked(project)
    if (!root || !pulls.targetOf(order.pull, root.path)) return { reason: 'gone' }
    return pulls.arrange(order, authorized)
  }

  async function recordOf(project: string, id: string): Promise<string | undefined> {
    const root = await projects.checked(project)
    return root && pulls.available() ? pulls.targetOf(id, root.path)?.pull : undefined
  }

  /** Ordnet Epics und Features eines Projekts; das Tor hat es schon geprüft, zählen muss auch, ob es noch offen ist. */
  async function rank({ project, ...order }: RemoteRanking, authorized: () => boolean): Promise<RemoteRanked> {
    const root = await projects.checked(project)
    if (!root || !pulls.available()) return { reason: 'gone' }
    return (await board?.rank(root.path, order, authorized)) ?? { reason: 'gone' }
  }

  function combine(results: readonly { project: string; value: RemotePullList }[]) {
    return pulls.combine(
      results.flatMap(({ project, value }) => {
        const root = projects.projectOf(project)
        return root ? [{ root: root.path, value }] : []
      })
    )
  }
  return { list, inspect, readAtOnce, arrange, recordOf, renew: pulls.renew, rank, project, combine }
}
