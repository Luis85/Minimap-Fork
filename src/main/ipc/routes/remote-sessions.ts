/**
 * Welche Sessions das Handy sieht (remote-control/08): jede laufende dieses Rechners, die der offenen Projekte und,
 * nur lesbar, die der übrigen. Jede steht einmal da, auch wenn mehrere offene Projekte sie enthalten.
 */
import { basename } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import { containsPath } from '../../../shared/path-containment'
import type { RemoteRow } from '../../../shared/remote'
import type { Session } from '../../../shared/session'
import type { OpenEnvironment } from '../../ports/window-registry'
import type { NativeSessions } from '../../sessions'
import type { RemoteSources } from './remote-control'

export interface RemoteTarget {
  /** Das Projekt der Session. */
  environment: OpenEnvironment
  /** Das Projekt hat ein Fenster. Nur dann nimmt der Rechner für die Session etwas an. */
  open: boolean
  session: Session
}

function visible(session: Session): boolean {
  return (
    !session.archived &&
    session.status !== 'ended' &&
    session.location !== 'nowhere' &&
    !session.worktreeRemoved &&
    !!(session.status || session.location)
  )
}

/** Was eine Session über das Öffnen und Schließen von Projekten hinweg erkennt. */
export const identityOf = ({ kind, id }: Session): string => JSON.stringify([kind ?? 'terminal', id])

/** Wo die Session läuft, in den Wörtern der Handyseite; ohne festgestellten Ort nichts. */
function placeOf({ kind, location, hostApp }: Session): RemoteRow['place'] {
  if (kind === 'native') return 'chat'
  if (location === 'app') return 'terminal'
  if (location === 'terminal') return hostApp ?? 'external'
  return location === 'background' ? 'background' : undefined
}

/** Die Zeile der Session, ohne Pfade des Rechners. */
export function rowOf(id: string, { session, environment, open }: RemoteTarget): RemoteRow {
  const { status, waitingFor, limitUntil, lastActivity } = session
  const place = placeOf(session)
  return {
    id,
    kind: session.kind ?? 'terminal',
    project: environment.name,
    provider: session.providerId ?? 'Claude',
    status: status ?? 'running',
    title: session.title || session.lastMessage?.slice(0, 100) || session.id.slice(0, 8),
    ...(place && { place }),
    ...(!open && { closed: true }),
    ...(waitingFor && { waitingFor: waitingFor.slice(0, 200) }),
    ...(limitUntil !== undefined && { limitUntil }),
    // Als Dauer statt als Zeitpunkt: Die Uhr des Handys kann anders gehen.
    ...(lastActivity > 0 && { quietMs: Math.max(0, Date.now() - lastActivity) })
  }
}

export function remoteSessions(sessions: NativeSessions, sources: RemoteSources) {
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

  /** Alle Sessions, die das Handy jetzt zeigt, nach einer Kennung, die beim Öffnen und Schließen von Projekten bleibt. */
  async function collect(): Promise<Map<string, RemoteTarget>> {
    const found = new Map<string, RemoteTarget>()
    const listed = new Set<string>()
    function offer(target: RemoteTarget): void {
      const { session } = target
      const identity = identityOf(session)
      // Was ein offenes Projekt kennt, auch archiviert, entscheidet dessen Liste.
      if (!target.open && listed.has(identity)) return
      listed.add(identity)
      if (!visible(session)) return
      const before = found.get(identity)
      if (!before || closer(target, before)) found.set(identity, target)
    }

    const environments = new Map(pages().map(({ environment }) => [environment.path, environment]))
    for (const environment of environments.values()) {
      const other = await sources.list.environmentList(environment.path).catch(() => undefined)
      if (!isOpen(environment.path)) continue
      const own = [...sessions.overview.list(environment.path).sessions, ...(other?.sessions ?? [])]
      for (const session of own) offer({ environment, open: true, session })
    }
    const elsewhere = await sources.list.runningElsewhere().catch(() => [])
    for (const { project, session } of elsewhere) offer({ environment: projectAt(project), open: false, session })
    for (const root of sessions.overview.roots()) {
      if (isOpen(root)) continue
      for (const session of sessions.overview.list(root).sessions)
        offer({ environment: projectAt(root), open: false, session })
    }
    return found
  }

  /** Der frische Stand einer Session aus einem geschlossenen Projekt; nichts, wenn sie endete oder ein Fenster aufging. */
  async function closedSession({ session: { id } }: RemoteTarget): Promise<Session | undefined> {
    const elsewhere = await sources.list.runningElsewhere().catch(() => [])
    const session = elsewhere.find((row) => row.session.id === id)?.session
    return session && visible(session) ? session : undefined
  }

  return { collect, isOpen, openProjects, pageOf, closedSession }
}
