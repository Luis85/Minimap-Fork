/**
 * Wie es einer verknüpften Quelle auf der Canvas geht (whiteboard-canvas/04): gefunden, verschoben,
 * fehlend, unzugänglich oder noch nicht gelesen. Rein, ohne Oberfläche; die Karten lesen nur, sie
 * schreiben nie ins Dokument und starten nichts.
 */
import type { SessionId } from '../../../shared/brands'
import type { FilePreview } from '../../../shared/explorer'
import { sessionByAnyId, type Session } from '../../../shared/session'
import type { Ticket, WorkflowSnapshot } from '../../../shared/workflow/model'

export type SourceState<T> =
  | { kind: 'loading' }
  | { kind: 'found'; value: T }
  /** Unter anderem Pfad wiedergefunden; der Knoten zeigt noch den alten. */
  | { kind: 'moved'; value: T }
  | { kind: 'missing' }
  | { kind: 'denied' }

const LOADING = { kind: 'loading' } as const
const MISSING = { kind: 'missing' } as const
const DENIED = { kind: 'denied' } as const

/** Kein Zugriff auf die Datei: `outside` und `unreadable`. Dateiknoten selbst nennen den Grund über `cardReason`. */
const deniedFile = (preview: FilePreview | undefined): boolean =>
  preview?.kind === 'unavailable' && preview.reason !== 'missing'

/** Dateiname, Nummer und Feature aus `<feature>/issues/<NN>-<name>.md`, so weit der Pfad sie hergibt. */
function ticketPlace(path: string): { name: string; number?: string; feature?: string } {
  const parts = path.split('/')
  const name = parts.at(-1) ?? ''
  const number = /^(\d+)-/.exec(name)?.[1]
  const feature = parts.at(-2) === 'issues' ? parts.at(-3) : undefined
  return { name, ...(number && { number }), ...(feature && { feature }) }
}

/** Genau ein Treffer, sonst keiner. */
const only = (tickets: Ticket[]): Ticket | undefined => (tickets.length === 1 ? tickets[0] : undefined)

/**
 * Ein Ticket an anderem Ort, nur eindeutig: gleiches Feature mit gleicher Nummer (umbenannt, wie
 * Blocker ein Ticket nennen), sonst derselbe Dateiname in einem anderen Ordner.
 */
function movedTicket(path: string, tickets: readonly Ticket[]): Ticket | undefined {
  const place = ticketPlace(path)
  if (place.number && place.feature) {
    const same = only(
      tickets.filter((one) => one.feature === place.feature && Number(one.number) === Number(place.number))
    )
    if (same) return same
  }
  return only(tickets.filter((one) => ticketPlace(one.path).name === place.name))
}

/**
 * Das Ticket hinter einem Dateiknoten. `path` relativ zur Umgebung, fehlt bis zur Meldung des Ziels; `backlog` fehlt, solange der
 * Stand des Boards nicht gelesen ist; `preview` ist der Zugriff auf die Datei selbst, sobald bekannt.
 */
export function ticketState(
  path: string | undefined,
  backlog: Pick<WorkflowSnapshot, 'tickets' | 'unreadable' | 'problem'> | undefined,
  preview: FilePreview | undefined
): SourceState<Ticket> {
  // Ohne Zugriff auf die Datei gibt es kein Ticket, ob der Backlog schon gelesen ist oder nicht.
  if (deniedFile(preview)) return DENIED
  // Solange das Ziel des Knotens nicht gemeldet ist, ist der Pfad im Knoten noch keiner der Umgebung.
  if (!backlog || path === undefined) return LOADING
  const found = backlog.tickets.find((one) => one.path === path)
  if (found) return { kind: 'found', value: found }
  if (backlog.unreadable.includes(path)) return DENIED
  const moved = movedTicket(path, backlog.tickets)
  if (moved) return { kind: 'moved', value: moved }
  // Ohne lesbaren Backlog lässt sich nicht sagen, dass es fehlt; ohne Ordner gibt es keine Tickets.
  if (backlog.problem && backlog.problem !== 'missing') return DENIED
  return MISSING
}

/** Wie die Liste der Sessions eine ID kennt (`stores/sessions.ts`, `availability`). */
export type SessionAvailability = 'checking' | 'unavailable' | 'available' | 'deleted' | 'missing'

/** Die Session hinter einem Textknoten; auch unter einer früheren ID (`replaces`). */
export function sessionState(
  id: string,
  sessions: readonly Session[] | undefined,
  availability: (id: SessionId) => SessionAvailability
): SourceState<Session> {
  const key = id as SessionId
  const found = sessions && sessionByAnyId([...sessions], key)
  if (found) return { kind: 'found', value: found }
  const known = availability(key)
  if (known === 'checking' || (known === 'available' && !sessions)) return LOADING
  return known === 'unavailable' ? DENIED : MISSING
}

/** Die Wörter für die Zustände ohne Quelle; `found` hat keins, die Karte zeigt dann die Quelle. */
export interface SourceStateWords {
  loading: string
  moved: string
  missing: string
  denied: string
}

export function sourceStateWord(state: SourceState<unknown>, words: SourceStateWords): string | undefined {
  return state.kind === 'found' ? undefined : words[state.kind]
}
