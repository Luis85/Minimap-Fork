/**
 * Die Kennungen, unter denen das Handy Sessions und Projekte kennt, statt ihrer IDs und Pfade auf dem Rechner. Eine
 * Kennung gilt, solange die Freigabe läuft; aus ihr findet nur der Rechner zurück.
 */
import type { AbsolutePath } from '../../shared/brands'
import { identityOf } from '../../shared/remote/rows'
import type { remoteSessions, RemoteTarget } from './visible-sessions'

export function sessionIds() {
  const ids = new Map<string, string>()
  const targets = new Map<string, RemoteTarget>()
  /** Die Kennung der Session; sie bleibt, wenn ihr Projekt auf- oder zugeht. */
  function idOf(target: RemoteTarget): string {
    const identity = identityOf(target.session)
    const id = ids.get(identity) ?? crypto.randomUUID()
    ids.set(identity, id)
    targets.set(id, target)
    return id
  }
  return {
    idOf,
    // Die Liste eines einzelnen Projekts kennt weder das Fenster der Session noch
    // ein näheres offenes Projekt. Nur die vollständige Liste darf ein Ziel ändern.
    idForPull: (target: RemoteTarget) => ids.get(identityOf(target.session)) ?? idOf(target),
    targetOf: (id: string): RemoteTarget | undefined => targets.get(id),
    /** Auch für bekannte Kennungen zählen der heutige Ort und das Ziel nach der Prüfung. */
    async checked(id: string, allowed: (target: RemoteTarget) => Promise<boolean>) {
      const target = targets.get(id)
      if (!target) return
      const { path } = target.environment
      const { cwd, worktree } = target.session
      if (!(await allowed(target))) return
      const latest = targets.get(id)
      if (latest?.environment.path === path && latest.session.cwd === cwd && latest.session.worktree === worktree)
        return latest
      return
    },
    /**
     * Vor einem Lesen der Liste gerufen, danach mit dem Gefundenen: Was davor bekannt war und fehlt, wird vergessen. Was
     * erst während des Lesens dazukommt, stammt aus einem neueren Lesen und bleibt.
     */
    keepOnly() {
      const before = [...ids]
      return (found: ReadonlyMap<string, RemoteTarget>): void => {
        for (const [identity, id] of before)
          if (!found.has(identity)) {
            ids.delete(identity)
            targets.delete(id)
          }
      }
    }
  }
}

export function openProjectIds(
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'allowedProject'>,
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
) {
  const ids = new Map<AbsolutePath, string>()
  const open = () =>
    (current() ? remote.openProjects() : []).map((environment) => {
      const { path, name } = environment
      const id = ids.get(path) ?? crypto.randomUUID()
      ids.set(path, id)
      return { id, name, environment }
    })
  const projectOf = (id: string) => open().find((project) => project.id === id)?.environment
  return {
    /** Nur weiterhin offene Projekte. Eine früher ausgegebene Kennung ist keine Berechtigung. */
    async checked(id: string) {
      const project = projectOf(id)
      if (!project || !(await remote.allowedProject(project.path))) return
      return projectOf(id)
    },
    async visible() {
      const projects = open()
      const allowed = await Promise.all(projects.map(({ environment }) => remote.allowedProject(environment.path)))
      const visible = new Set(projects.filter((_, index) => allowed[index]).map(({ id }) => id))
      return open()
        .filter(({ id }) => visible.has(id))
        .map(({ id, name }) => ({ id, name }))
    },
    list: () => open().map(({ id, name }) => ({ id, name })),
    /** Die Kennung eines offenen Projekts. */
    idOf: (root: AbsolutePath) => open().find(({ environment }) => environment.path === root)?.id,
    projectOf
  }
}
