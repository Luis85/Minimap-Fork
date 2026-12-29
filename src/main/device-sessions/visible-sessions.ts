/**
 * Welche Sessions das Handy sieht (remote-control/08): jede laufende dieses Rechners, die der offenen Projekte und,
 * nur lesbar, die der übrigen. Jede steht einmal da, auch wenn mehrere offene Projekte sie enthalten.
 */
import { basename } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { containsPath, sameFolder } from '../../shared/path-containment'
import { identityOf, visible } from '../../shared/remote/rows'
import type { Session } from '../../shared/session'
import type { OpenEnvironment } from '../ports/window-registry'
import type { NativeSessions } from '../sessions'
import type { RemoteSources } from './sources'

export interface RemoteTarget {
  /** Das Projekt der Session. */
  environment: OpenEnvironment
  /** Das Projekt hat ein Fenster. Nur dann nimmt der Rechner für die Session etwas an. */
  open: boolean
  session: Session
}

export function remoteSessions(sessions: NativeSessions, sources: RemoteSources) {
  // Auch eine Umgebung über dem Datenordner kann einzelne gesperrte Sessions enthalten.
  // Nur die zentrale Regel kennt die Ausnahmen und löst Verweise auf (E267, E278).
  async function allowedProject(path: string): Promise<boolean> {
    const rule = sources.dataFolder
    if (!rule) return true
    const device = { kind: 'device' } as const
    return !(await rule.closed(path, device)) && !(await rule.closed(path, device, { follow: false }))
  }

  function allowed(target: RemoteTarget, check = allowedProject): Promise<boolean> {
    return visible(target.session) ? allowedLocation(target, check) : Promise.resolve(false)
  }

  /** Ein Start kann bereits geendet haben, während das Handy noch auf seine Bestätigung wartet. */
  async function allowedLocation({ environment, session }: RemoteTarget, check = allowedProject): Promise<boolean> {
    const paths = new Set([environment.path, session.cwd])
    if (session.worktree !== undefined) paths.add(session.worktree)
    for (const path of paths) if (!(await check(path))) return false
    return true
  }

  const pages = () => sources.registry.environmentPages().filter(({ page }) => !page.isClosed())
  const isOpen = (path: string): boolean => pages().some(({ environment }) => environment.path === path)
  /** Die offenen Projekte, jedes einmal, nach dem Namen. */
  const openProjects = (): OpenEnvironment[] =>
    [...new Map(pages().map(({ environment }) => [environment.path, environment])).values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    )
  /** Ein Fenster des Projekts; ohne ist es nicht offen. */
  const pageOf = (path: string) => pages().find(({ environment }) => environment.path === path)?.page

  function projectAt(path: AbsolutePath): OpenEnvironment {
    const known = sources.recentEnvironments().find((recent) => recent.path === path)
    return { path, name: known?.name ?? (basename(path) || path) }
  }

  /** Von zwei offenen Projekten mit derselben Session das, in dessen Fenster sie angehängt ist, sonst das innere. */
  function closer(next: RemoteTarget, before: RemoteTarget): boolean {
    const owner = sources.terminals.terminalOwner(next.session.id)
    const attached = pages().find(({ page }) => page.id === owner?.id)?.environment.path
    if (attached === before.environment.path) return false
    if (attached === next.environment.path) return true
    return containsPath(before.environment.path, next.environment.path, sources.pathPlatform)
  }

  /** Sichtbarkeit, Vorrang und Ordnerprüfungen gelten jeweils für genau einen Abruf. */
  function selection() {
    const found = new Map<string, RemoteTarget>()
    const listed = new Set<string>()
    // Nur innerhalb derselben Liste teilen Sessions die Prüfung ihres Projektordners.
    const checked = new Map<string, Promise<boolean>>()
    function check(path: string) {
      const result = checked.get(path) ?? allowedProject(path)
      checked.set(path, result)
      return result
    }
    async function offer(target: RemoteTarget) {
      const { session } = target
      const identity = identityOf(session)
      // Was ein offenes Projekt kennt, auch archiviert, entscheidet dessen Liste.
      if (!target.open && listed.has(identity)) return
      listed.add(identity)
      if (!(await allowed(target, check))) return
      const before = found.get(identity)
      if (!before || closer(target, before)) found.set(identity, target)
    }

    async function offerOpen(environment: OpenEnvironment) {
      if (!(await check(environment.path))) return
      // Eine bestätigte Teilliste gilt. Ein fehlgeschlagener Abruf darf keine Sessionkennungen verwerfen.
      const other = await sources.list.environmentList(environment.path)
      if (!isOpen(environment.path)) return
      const own = [...sessions.overview.list(environment.path).sessions, ...other.sessions]
      for (const session of own) await offer({ environment, open: true, session })
    }
    return { found, check, offer, offerOpen }
  }

  /** Alle Sessions, die das Handy jetzt zeigt, nach einer Kennung, die beim Öffnen und Schließen von Projekten bleibt. */
  async function collect(only?: AbsolutePath): Promise<Map<string, RemoteTarget>> {
    const { found, check, offer, offerOpen } = selection()
    const offered = new Set<AbsolutePath>()
    async function offerProjects() {
      const next = openProjects().filter(({ path }) => !offered.has(path) && (only === undefined || path === only))
      for (const environment of next) {
        offered.add(environment.path)
        await offerOpen(environment)
      }
    }
    await offerProjects()
    // Die Prüfung eines Pull Requests gilt nur für die gewählte offene Umgebung.
    if (only !== undefined) return found
    const elsewhere = await sources.list.runningElsewhere()
    for (const { project, session } of elsewhere) await offer({ environment: projectAt(project), open: false, session })
    for (const root of sessions.overview.roots()) {
      if (isOpen(root) || !(await check(root))) continue
      for (const session of sessions.overview.list(root).sessions)
        await offer({ environment: projectAt(root), open: false, session })
    }
    // Ging inzwischen eines auf, etwa gleich nach dem Start der App, stand es in keinem der beiden Teile.
    await offerProjects()
    return found
  }

  /**
   * Der frische Stand einer Session der CLI. Nichts, wenn das Handy sie nicht mehr sehen darf: Sie endete, ist
   * archiviert oder ausgeblendet, oder ihr Projekt ging auf oder zu.
   */
  async function latest(target: RemoteTarget): Promise<Session | undefined> {
    const { environment, open } = target
    if (open !== isOpen(environment.path) || !(await allowed(target))) return
    const identity = identityOf(target.session)
    const session = open
      ? (await sources.list.environmentList(environment.path)).sessions.find((row) => identityOf(row) === identity)
      : (await sources.list.runningElsewhere()).find(
          ({ project, session }) =>
            sameFolder(project, environment.path, sources.pathPlatform) && identityOf(session) === identity
        )?.session
    if (!session || !(await allowed({ ...target, session }))) return
    return open === isOpen(environment.path) ? session : undefined
  }

  return { collect, isOpen, openProjects, pageOf, latest, allowed, allowedLocation, allowedProject }
}
