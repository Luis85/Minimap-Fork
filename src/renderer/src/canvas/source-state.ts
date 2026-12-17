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

/** Die Datei-Vorschau als Zustand; `outside` und `unreadable` heißen: kein Zugriff. */
export function fileState(preview: FilePreview | undefined): SourceState<FilePreview> {
  if (!preview) return LOADING
  if (preview.kind !== 'unavailable') return { kind: 'found', value: preview }
  return preview.reason === 'missing' ? MISSING : DENIED
}

/** Dateiname, Name ohne Nummer, Nummer und Feature aus `<feature>/issues/<NN>-<name>.md`, so weit vorhanden. */
function ticketPlace(path: string): { name: string; slug: string; number?: string; feature?: string } {
  const parts = path.split('/')
  const name = parts.at(-1) ?? ''
  const match = /^(\d+)-(.+)$/.exec(name)
  const feature = parts.at(-2) === 'issues' ? parts.at(-3) : undefined
  return { name, slug: match?.[2] ?? name, ...(match?.[1] && { number: match[1] }), ...(feature && { feature }) }
}

/** Genau ein Treffer, sonst keiner. */
const only = (tickets: Ticket[]): Ticket | undefined => (tickets.length === 1 ? tickets[0] : undefined)

/**
 * Ein Ticket an anderem Ort, nur eindeutig: gleicher Dateiname (anderer Ordner), gleicher Name mit
 * neuer Nummer (anderes Feature) oder gleiche Nummer im selben Feature (umbenannt).
 */
function movedTicket(path: string, tickets: readonly Ticket[]): Ticket | undefined {
  const place = ticketPlace(path)
  const places = tickets.map((one) => [one, ticketPlace(one.path)] as const)
  const sameName = places.filter(([, other]) => other.name === place.name)
  if (sameName.length > 0) return only(sameName.map(([one]) => one))
  const sameSlug = places.filter(([, other]) => other.slug === place.slug)
  if (sameSlug.length > 0) return only(sameSlug.map(([one]) => one))
  if (!place.number || !place.feature) return undefined
  return only(tickets.filter((one) => one.feature === place.feature && Number(one.number) === Number(place.number)))
}

/**
 * Das Ticket hinter einem Dateiknoten. `path` relativ zur Umgebung; `backlog` fehlt, solange der
 * Stand des Boards nicht gelesen ist; `preview` ist der Zugriff auf die Datei selbst, sobald bekannt.
 */
export function ticketState(
  path: string,
  backlog: Pick<WorkflowSnapshot, 'tickets' | 'unreadable' | 'problem'> | undefined,
  preview: FilePreview | undefined
): SourceState<Ticket> {
  // Ohne Zugriff auf die Datei gibt es kein Ticket, ob der Backlog schon gelesen ist oder nicht.
  if (fileState(preview).kind === 'denied') return DENIED
  if (!backlog) return LOADING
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
