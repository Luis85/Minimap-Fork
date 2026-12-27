/** Eine Geräteoperation darf nur in ihrem geprüften Projekt lesen. Die Kennungen gelten für diese Freigabe. */
import type { RemotePullAnswer, RemotePullList, RemotePullSessions } from '../../shared/remote/pulls'
import type { openProjectIds } from './phone-ids'
import type { remotePulls } from './pulls'
import type { pullSessionAccess } from './pull-sessions'

interface Inspection {
  details?: RemotePullAnswer
  sessions?: RemotePullSessions
}

export function createPullBackend(
  pulls: ReturnType<typeof remotePulls>,
  pullSessions: ReturnType<typeof pullSessionAccess>,
  projects: ReturnType<typeof openProjectIds>
) {
  function project(id: string) {
    const target = pulls.targetOf(id)
    return target && projects.idOf(target.root)
  }

  async function list(project: string): Promise<RemotePullList> {
    const root = await projects.checked(project)
    if (!root) return { rows: [], projects: [] }
    const value = await pulls.listAt(root.path, root.name)
    return (await projects.checked(project)) ? value : { rows: [], projects: [] }
  }

  async function inspect(project: string, id: string): Promise<Inspection | undefined> {
    const root = await projects.checked(project)
    if (!root || !pulls.available()) return
    const target = pulls.targetOf(id, root.path)
    if (!target) return
    const [details, sessions] = await Promise.all([pulls.readAt(id, target), pullSessions.listAt(id, target)])
    if (!details && !sessions) return
    if (!(await projects.checked(project)) || !pulls.available() || !pulls.targetOf(id, root.path)) return
    return { ...(details && { details }), ...(sessions && { sessions }) }
  }

  function combine(results: readonly { project: string; value: RemotePullList }[]) {
    return pulls.combine(
      results.flatMap(({ project, value }) => {
        const root = projects.projectOf(project)
        return root ? [{ root: root.path, value }] : []
      })
    )
  }
  return { list, inspect, project, combine }
}
