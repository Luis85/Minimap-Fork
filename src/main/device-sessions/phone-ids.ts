/**
 * Die Kennungen, unter denen das Handy Sessions, Projekte und Pull Requests kennt, statt ihrer IDs und Pfade auf dem
 * Rechner. Aus einer Kennung findet nur der Rechner zurück. Sie bleibt über Freigaben und Neustarts dieselbe, damit das
 * Handy nach einem Update im selben Chat weiterarbeitet (remote-control/121).
 */
import { createHmac } from 'node:crypto'
import type { AbsolutePath } from '../../shared/brands'
import { identityOf } from '../../shared/remote/rows'
import type { Session } from '../../shared/session'
import type { NativeSessions } from '../sessions'
import type { remoteSessions, RemoteTarget } from './visible-sessions'

/** Macht aus dem, woran der Rechner etwas erkennt, die Kennung fürs Handy, in der Form einer UUID (Fassung 8). */
export function phoneNames(key: string) {
  return (kind: 'session' | 'project' | 'pull', identity: string): string => {
    const hash = createHmac('sha256', key).update(`${kind}\0${identity}`).digest('hex')
    return [
      hash.slice(0, 8),
      hash.slice(8, 12),
      `8${hash.slice(13, 16)}`,
      `8${hash.slice(17, 20)}`,
      hash.slice(20, 32)
    ].join('-')
  }
}
type PhoneNames = ReturnType<typeof phoneNames>

export function sessionIds(nameOf: PhoneNames) {
  const ids = new Map<string, string>()
  const targets = new Map<string, RemoteTarget>()
  /** Die Kennung der Session; sie bleibt, wenn ihr Projekt auf- oder zugeht. */
  function idOf(target: RemoteTarget): string {
    const identity = identityOf(target.session)
    const id = ids.get(identity) ?? nameOf('session', identity)
    ids.set(identity, id)
    targets.set(id, target)
    return id
  }
  return {
    idOf,
    // Die Liste eines einzelnen Projekts kennt weder das Fenster der Session noch
    // ein näheres offenes Projekt. Nur die vollständige Liste darf ein Ziel ändern.
    idForPull: (target: RemoteTarget) => ids.get(identityOf(target.session)) ?? idOf(target),
    /** Die Kennung einer Session, die das Handy schon kennt. */
    knownId: (session: Parameters<typeof identityOf>[0]): string | undefined => ids.get(identityOf(session)),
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

/** Diese Sessions eines Projekts, auch unter einer früheren Kennung; nur, was das Handy schon kennt. */
export const knownChats =
  (sessions: Pick<NativeSessions, 'overview'>, knownId: (session: Session) => string | undefined) =>
  (root: AbsolutePath, named: readonly string[]): string[] =>
    sessions.overview
      .list(root)
      .sessions.flatMap((session) =>
        [session.id, ...(session.replaces ?? [])].some((id) => named.includes(id)) ? (knownId(session) ?? []) : []
      )

/** Ein Projekt behält seine Kennung, wenn sein Fenster auf- oder zugeht. */
export function projectIds(
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'allowedProject'>,
  /** Ob die Freigabe noch läuft. */
  current: () => boolean,
  nameOf: PhoneNames
) {
  const ids = new Map<AbsolutePath, string>()
  function idFor(path: AbsolutePath): string {
    const id = ids.get(path) ?? nameOf('project', path)
    ids.set(path, id)
    return id
  }
  const open = () =>
    (current() ? remote.openProjects() : []).map((environment) => ({
      id: idFor(environment.path),
      name: environment.name,
      environment
    }))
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
    /** Die Kennung jedes Projekts, auch eines geschlossenen; zurück führt `pathOf`. */
    idFor,
    pathOf: (id: string) => [...ids].find(([, known]) => known === id)?.[0],
    list: () => open().map(({ id, name }) => ({ id, name })),
    /** Die Kennung eines offenen Projekts. */
    idOf: (root: AbsolutePath) => open().find(({ environment }) => environment.path === root)?.id,
    projectOf
  }
}
