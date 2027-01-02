/**
 * Was zu einem Release gehört und wie weit es ist: löst Umfang und Ticket-Listen gegen das Board auf (D3, D5), zählt
 * den Fortschritt (D12, nach dem Veröffentlichen fest: D30), in wie vielen offenen Releases ein Ticket (D10) und in welchen ein Eintrag steht. Rein.
 */
import type { EntryPath } from '../brands'
import { isArchived, isDone } from '../workflow/board'
import type { Feature, Ticket, WorkflowEpic } from '../workflow/model'
import { compareVersions } from '../util/semver'
import { isOpenRelease, type Release, type ScopeEntry } from './model'

/** Was die Zählung von einem Ticket braucht; die App gibt das ganze, `npm run ueberblick` auch nur diesen Teil. */
export type ScopeTicket = Pick<Ticket, 'path' | 'feature' | 'number' | 'status' | 'archivedFrom'>

/** Der Teil des Boards, gegen den ein Release aufgelöst wird. */
export interface ReleaseBoard<T extends ScopeTicket = Ticket> {
  readonly features: readonly Pick<Feature, 'id' | 'epic' | 'sunset'>[]
  readonly tickets: readonly T[]
  /** Die eingetragenen Epics (`WorkflowConfig.epics`): Eines ohne Features gibt es auch, nur ohne Tickets. */
  readonly epics: readonly Pick<WorkflowEpic, 'id'>[]
}

/** Ein Eintrag mit seinem Ziel. Ohne `found` heißt er „nicht gefunden“ und hat keine Tickets. */
interface ResolvedEntry<T extends ScopeTicket = Ticket> extends ScopeEntry {
  readonly found: boolean
  readonly tickets: readonly T[]
}

/**
 * Findet ein Ticket unter `<bereich>/NN`. Wie bei `Blocked by`: Tragen zwei Dateien dieselbe Nummer, gilt die erste. Für
 * mehrere Einträge einmal geordnet: Ein großer Umfang gegen ein großes Board wären sonst Millionen Vergleiche.
 */
function ticketFinder<T extends ScopeTicket>(tickets: readonly T[], wanted: number): (id: string) => T | undefined {
  if (wanted < 2) return (id) => tickets.find((ticket) => ticketEntry(ticket).id === id)
  const byId = new Map(tickets.toReversed().map((ticket) => [ticketEntry(ticket).id, ticket]))
  return (id) => byId.get(id)
}

/** Löst die Einträge in ihrer Reihenfolge auf; ein Epic umfasst die Features mit `epic: "<id>"` in ihrer `spec.md`. */
export function resolveEntries<T extends ScopeTicket>(
  entries: readonly ScopeEntry[],
  board: ReleaseBoard<T>
): ResolvedEntry<T>[] {
  const ticketsIn = (features: ReadonlySet<string>): T[] =>
    board.tickets.filter((ticket) => features.has(ticket.feature))
  const ticketOf = ticketFinder(board.tickets, entries.length)
  return entries.map(({ kind, id }) => {
    if (kind === 'ticket') {
      const ticket = ticketOf(id)
      return { kind, id, found: !!ticket, tickets: ticket ? [ticket] : [] }
    }
    const members = board.features.filter((feature) => (kind === 'epic' ? feature.epic : feature.id) === id)
    const listed = kind === 'epic' && board.epics.some((epic) => epic.id === id)
    return {
      kind,
      id,
      found: listed || members.length > 0,
      tickets: ticketsIn(new Set(members.map((feature) => feature.id)))
    }
  })
}

/** Der Eintrag, der genau dieses Ticket meint; seine `id` ist `<bereich>/NN`, wie in `shipped`. */
export const ticketEntry = ({ feature, number }: Pick<Ticket, 'feature' | 'number'>): ScopeEntry => ({
  kind: 'ticket',
  id: `${feature}/${number}`
})

/** Löst Ticket-Kennungen `<bereich>/NN` auf, wie sie in `shipped` und `follow_ups` stehen; jede einmal. */
export const resolveTickets = <T extends ScopeTicket>(
  ids: readonly string[],
  board: ReleaseBoard<T>
): ResolvedEntry<T>[] =>
  resolveEntries(
    [...new Set(ids)].map((id) => ({ kind: 'ticket', id })),
    board
  )

/** Die Einträge, die für ein Release gelten: `shipped`, sobald es veröffentlicht ist, sonst der Umfang (Festlegung 7). */
export const releaseEntries = <T extends ScopeTicket>(
  release: Pick<Release, 'status' | 'scope' | 'shipped'>,
  board: ReleaseBoard<T>
): ResolvedEntry<T>[] =>
  release.status === 'released' ? resolveTickets(release.shipped, board) : resolveEntries(release.scope, board)

/** Die Tickets mehrerer Einträge, jedes einmal. */
export const ticketsOf = <T extends ScopeTicket>(entries: readonly ResolvedEntry<T>[]): T[] => [
  ...new Map(entries.flatMap(({ tickets }) => tickets.map((ticket) => [ticket.path, ticket] as const))).values()
]

/** Zahlen für „12 von 30 Tickets erledigt“ und „2 verworfen“. */
export interface TicketProgress {
  readonly done: number
  /** Der Nenner, ohne die verworfenen. */
  readonly total: number
  /** `wontfix`, archiviert ohne erledigt zu sein, oder in einem eingestellten Feature (D12). */
  readonly discarded: number
}

/** Der Fortschritt eines veröffentlichten Releases: fest, ohne Nenner und ohne den Stand der Tickets (D30). */
export interface ShippedProgress {
  /** So viele Tickets nennt `shipped`, auch verworfene und solche, die es nicht mehr gibt. */
  readonly shipped: number
}

/** Die Tickets, die im Nenner zählen, also ohne die verworfenen (`TicketProgress.discarded`, D12). */
export function countedTickets<T extends ScopeTicket>(
  tickets: readonly T[],
  { features }: Pick<ReleaseBoard, 'features'>
): T[] {
  const sunset = new Set(features.filter((feature) => feature.sunset).map(({ id }) => id))
  return tickets.filter(
    (ticket) => !sunset.has(ticket.feature) && ticket.status !== 'wontfix' && (!isArchived(ticket) || isDone(ticket))
  )
}

/** Der Fortschritt über `tickets`, etwa die eines Epics oder Features im Umfang. */
export function countProgress(tickets: readonly ScopeTicket[], board: Pick<ReleaseBoard, 'features'>): TicketProgress {
  const counted = countedTickets(tickets, board)
  return { done: counted.filter(isDone).length, total: counted.length, discarded: tickets.length - counted.length }
}

/**
 * Der Fortschritt eines Releases: veröffentlicht die Zahl aus `shipped` (jede Kennung einmal), sonst gezählt über den
 * lebendigen Umfang; `missing`: so viele Einträge sind „nicht gefunden“.
 */
export function releaseProgress(
  release: Pick<Release, 'status' | 'scope' | 'shipped'>,
  board: ReleaseBoard<ScopeTicket>
): (TicketProgress & { readonly missing: number }) | ShippedProgress {
  if (release.status === 'released') return { shipped: new Set(release.shipped).size }
  return scopeProgress(resolveEntries(release.scope, board), board)
}

/** Der Fortschritt über einen schon aufgelösten Umfang. */
export function scopeProgress(
  entries: readonly ResolvedEntry<ScopeTicket>[],
  board: Pick<ReleaseBoard, 'features'>
): TicketProgress & { readonly missing: number } {
  return { ...countProgress(ticketsOf(entries), board), missing: entries.filter(({ found }) => !found).length }
}

/** Je Ticketpfad, in wie vielen offenen Releases es steht; ein Ticket in keinem fehlt (D10, D13). */
export function openReleaseCounts(
  releases: readonly Pick<Release, 'status' | 'scope'>[],
  board: ReleaseBoard
): Map<EntryPath, number> {
  const counts = new Map<EntryPath, number>()
  for (const release of releases.filter(isOpenRelease)) {
    for (const { path } of ticketsOf(resolveEntries(release.scope, board)))
      counts.set(path, (counts.get(path) ?? 0) + 1)
  }
  return counts
}

/** Zwei Einträge meinen dasselbe Ziel, wenn dieser Schlüssel gleich ist. */
export const scopeKey = ({ kind, id }: ScopeEntry): string => `${kind}:${id}`

/**
 * Sagt je Eintrag, in welchen offenen Releases er steht, die kleinste Version zuerst (Festlegung 15): selbst oder über
 * sein Feature oder Epic, nie über einzelne seiner Tickets.
 */
export function openVersions(
  releases: readonly Pick<Release, 'version' | 'status' | 'scope'>[],
  { features }: Pick<ReleaseBoard, 'features'>
): (entry: ScopeEntry) => readonly string[] {
  const open = releases
    .filter(isOpenRelease)
    .map(({ version, scope }) => ({ version, keys: new Set(scope.map(scopeKey)) }))
    .sort((a, b) => compareVersions(a.version, b.version))
  const epics = new Map(features.map(({ id, epic }) => [id, epic]))
  return (entry) => {
    const feature = entry.kind === 'ticket' ? entry.id.slice(0, entry.id.lastIndexOf('/')) : entry.id
    const epic = entry.kind === 'epic' ? undefined : epics.get(feature)
    const holders = [
      scopeKey(entry),
      ...(entry.kind === 'ticket' ? [scopeKey({ kind: 'feature', id: feature })] : []),
      ...(epic ? [scopeKey({ kind: 'epic', id: epic })] : [])
    ]
    return open.filter(({ keys }) => holders.some((key) => keys.has(key))).map(({ version }) => version)
  }
}
