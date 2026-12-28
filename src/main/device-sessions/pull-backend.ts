/** Eine Geräteoperation darf nur in ihrem geprüften Projekt lesen. Die Kennungen gelten für diese Freigabe. */
import type { RemoteArranged, RemoteArrangement, RemotePullList } from '../../shared/remote/pulls'
import type { DevicePulls, PullListWish } from '../ports/device-pulls'
import type { projectIds } from './phone-ids'
import type { remotePulls } from './pulls'
import type { pullSessionAccess } from './pull-sessions'

const nothing = (): RemotePullList => ({ rows: [], branches: [], projects: [] })

export function createPullBackend(
  pulls: ReturnType<typeof remotePulls>,
  pullSessions: ReturnType<typeof pullSessionAccess>,
  projects: ReturnType<typeof projectIds>
): DevicePulls {
  function project(id: string) {
    const target = pulls.targetOf(id)
    return target && projects.idOf(target.root)
  }

  async function list(project: string, { past, features }: PullListWish = {}): Promise<RemotePullList> {
    const root = await projects.checked(project)
    if (!root) return nothing()
    const value = await (past === undefined
      ? pulls.listAt(root.path, root.name, features)
      : pulls.pastAt(root.path, root.name, past))
    return (await projects.checked(project)) ? value : nothing()
  }

  async function inspect(project: string, id: string, signal: AbortSignal) {
    const root = await projects.checked(project)
    if (signal.aborted || !root || !pulls.available()) return
    const target = pulls.targetOf(id, root.path)
    if (!target) return
    const [details, sessions] = await Promise.all([pulls.readAt(id, target, signal), pullSessions.listAt(id, target)])
    if (signal.aborted || (!details && !sessions)) return
    if (!(await projects.checked(project)) || !pulls.available() || !pulls.targetOf(id, root.path)) return
    return { ...(details && { details }), ...(sessions && { sessions }) }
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

  function combine(results: readonly { project: string; value: RemotePullList }[]) {
    return pulls.combine(
      results.flatMap(({ project, value }) => {
        const root = projects.projectOf(project)
        return root ? [{ root: root.path, value }] : []
      })
    )
  }
  return { list, inspect, arrange, project, combine }
}
