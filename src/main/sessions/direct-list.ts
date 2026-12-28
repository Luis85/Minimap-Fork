/** Eine CLI kann vor dem ersten Transkript laufen. Für solche PTYs liefert der Kern selbst die Zeile. */
import type { SessionRecord } from '../../shared/sessions/session-record'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { Session } from '../../shared/session'
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import { worktreeRootOf } from '../../shared/git/worktrees'
import { pathPlatform } from '../adapters/platform'
import type { SessionRegister } from './session-register'

function coreTerminal(row: SessionRecord, environment?: AbsolutePath) {
  return (
    row.kind === 'terminal' &&
    row.holder === 'core' &&
    !!row.backend.terminalId &&
    (!environment || row.place.environment === environment)
  )
}

function listedDirect(row: SessionRecord, environment?: AbsolutePath, hidden?: ReadonlySet<SessionId>) {
  return (
    coreTerminal(row, environment) &&
    !hidden?.has(row.id) &&
    !row.backend.handles.some((handle) => hidden?.has(handle)) &&
    (row.lifecycle === 'live' ||
      row.lifecycle === 'detached' ||
      row.lifecycle === 'starting' ||
      row.lifecycle === 'unclear')
  )
}

export function visibleDirect(row: SessionRecord, environment?: AbsolutePath, hidden?: ReadonlySet<SessionId>) {
  return row.lifecycle !== 'unclear' && listedDirect(row, environment, hidden)
}

function directTitle(row: SessionRecord) {
  const folder = row.place.cwd.split(/[\\/]/).filter(Boolean).at(-1)
  return row.title || (folder ? row.backend.provider + ' · ' + folder : row.backend.provider)
}

export function withDirectSessions(
  book: SessionRegister,
  rows: Session[],
  environment?: AbsolutePath,
  hidden?: ReadonlySet<SessionId>,
  rootsOf?: (environment: AbsolutePath) => readonly string[]
): Session[] {
  const active = new Map(
    book
      .snapshot()
      .records.filter((row) => listedDirect(row, environment, hidden))
      .map((row) => [row.id, row] as const)
  )
  if (!active.size) return rows
  const seen = new Set<Session['id']>()
  const listed: Session[] = []
  for (const item of rows) {
    const row = active.get(book.get(item.id)?.id ?? item.id)
    if (!row) {
      listed.push(item)
      continue
    }
    if (seen.has(row.id)) continue
    seen.add(row.id)
    listed.push(withTranscript(item, row))
  }
  const missing: Session[] = []
  for (const row of active.values()) {
    if (seen.has(row.id)) continue
    missing.push(withoutTranscript(row, rootsOf?.(row.place.environment) ?? []))
  }
  return [...missing, ...listed]
}

/** Eine vor dem PTY-Start gelesene Belegung darf beim Freigeben der Leihe keine
 * Lücke öffnen. Erst die aktuelle Liste darf Teilen und Git-Zustimmung anbieten.
 * Eine ausgeblendete Session verrät dabei weder Kennung noch Titel. */
export function unlistedDirectWriter(
  book: SessionRegister,
  root: AbsolutePath,
  path: string,
  platform: PathPlatform,
  listed: ReadonlySet<SessionId>
) {
  return book.snapshot().records.some((row) => {
    if (!coreTerminal(row, root) || !containsPath(path, row.place.cwd, platform)) return false
    // Ein verlorener Helfer belegt kein Prozessende. Bis zum Nachweis bleibt
    // auch eine zuvor schon gelistete PTY für andere Schreiber gesperrt.
    if (row.lifecycle === 'unclear') return !!row.writer
    return !listed.has(row.id) && visibleDirect(row, root)
  })
}

function withTranscript(item: Session, row: SessionRecord): Session {
  const common = { ...item, id: row.id, archived: false, title: item.title || directTitle(row) }
  if (row.lifecycle === 'unclear')
    return { ...common, unclear: true, location: undefined, status: undefined, detached: undefined }
  // Ein Transkript kann vor der PTY „beendet“ melden. Die laufende PTY bleibt erreichbar.
  return {
    ...common,
    status: item.status && item.status !== 'ended' ? item.status : 'running',
    location: 'app',
    detached: row.lifecycle === 'detached' ? true : undefined
  }
}

function withoutTranscript(row: SessionRecord, roots: readonly string[]): Session {
  return {
    id: row.id,
    kind: 'terminal',
    providerId: row.backend.provider,
    cwd: row.place.cwd,
    worktree: worktreeRootOf(row.place.cwd, roots, pathPlatform) ?? row.place.worktree,
    title: directTitle(row),
    archived: false,
    lastActivity: row.updatedAt,
    ...(row.lifecycle === 'unclear'
      ? { unclear: true as const }
      : { status: 'running' as const, location: 'app' as const }),
    origin: 'app',
    ...(row.lifecycle === 'detached' && { detached: true })
  }
}
