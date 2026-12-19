/**
 * Der Stoff der Ansicht „Kosten“ (kosten/06, 07): Der Hauptprozess schickt die
 * Sessions mit ihrem Verbrauch, die Zuordnung (kosten/04), die Namen, die
 * eigenen Preise und den Stand des Kostenbuchs; Summen und Beträge rechnet die
 * Oberfläche mit `sumSessions` und `estimateBucket`. So braucht ein Wechsel des
 * Zeitraums oder der Sortierung keine Anfrage.
 *
 * Schlank: je Session nur, was 06 und 07 zeigen. Die Summen je Modell, Effort
 * und Tag stehen als Liste (ohne den Schlüssel der Summen), getrennt nach
 * Session und Subagenten (für „Subagenten erkennbar“ auf der Sessionseite);
 * `costUsageOf` baut daraus wieder die Summen, die `sumSessions` nimmt.
 * Geänderte Pfade stehen relativ zur Umgebung, wie `SessionMetrics` sie hat.
 * Werte, keine Wörter: Status und Herkunft bleiben die der Session-Liste.
 */
import type { SessionId } from '../brands'
import type { SessionMetrics } from '../claude-data/session-metrics'
import type { ReportedUsage, Runtime, SessionUsage } from '../claude-data/usage-session'
import type { Route } from '../claude-data/usage-line'
import { addBucket, dayReader, mergeBuckets, type UsageBucket, type UsageBuckets } from '../claude-data/usage-sums'
import type { Origin, Session, SessionLocation, SessionStatus } from '../session'
import type { StartedFromPairs } from '../sessions/started-from'
import type { EpicSessions } from '../workflow/epic-sessions'
import type { WorkflowEpic, WorkflowSnapshot } from '../workflow/model'
import { assignCosts, type CostAssignment } from './assignment'
import type { PriceRead } from './price-file'
import { PRICES_AS_OF, type PriceEntry } from './prices'

/** Eine Session mit ihrem Verbrauch, ohne die Kennzahlen je Subagent und ohne doppelte Summen. */
export interface CostSession {
  sessionId: SessionId
  /** Die Summen nur aus dem Transkript der Session. */
  own: UsageBucket[]
  /** Die Summen aller Subagenten zusammen. */
  subagents: UsageBucket[]
  startedAt?: string
  endedAt?: string
  reported: ReportedUsage
  runtime?: Runtime
  modelTime?: number
  route: Route
  forkOf?: SessionId
  transcriptMissing: boolean
  metrics: SessionMetrics
}

/** Was die Seiten über eine Session aus der Session-Liste wissen; fehlt sie dort, fehlt alles. */
export interface CostSessionFacts {
  title?: string
  status?: SessionStatus
  origin?: Origin
  location?: SessionLocation
  archived?: true
}

/** Die Namen, die die Seiten zeigen; Typ und Feature eines Tickets stehen in der Zuordnung. */
export interface CostNames {
  features: Record<string, { title: string }>
  tickets: Record<string, { title: string; number: string; status: string }>
  /** Nur Epics aus der Konfiguration; ein Epic nur aus `epic:` hat keinen Titel. */
  epics: Record<string, { title: string }>
  sessions: Record<string, CostSessionFacts>
}

/** `stored`, `unavailable` und `newer` wie `CostBookRead.book` (kosten/05). */
export type CostBookState = 'stored' | 'unavailable' | 'newer'

export interface CostData {
  /** Zählt je Hauptprozess hoch; ein größerer Wert ist neuer (`followValue`). */
  revision: number
  /** Der Basisordner der Features, relativ zur Umgebung (Metazeile). */
  root: string
  /** IANA-Zeitzone der Kalendertage in den Summen. */
  timeZone: string
  /** Heute als `JJJJ-MM-TT` in `timeZone`, für 7 und 30 Tage. */
  today: string
  book: { state: CostBookState; rebuiltAt?: string }
  /** Die eigenen Einträge (`prices.json`); die eingebauten stehen in `BUILT_IN_PRICES`. Leer: keine eigenen Preise. */
  prices: { own: PriceEntry[]; invalid: boolean; builtInAsOf: string }
  sessions: CostSession[]
  assignment: CostAssignment
  names: CostNames
  /** Sessions, die gerade arbeiten (`running`, `needs-you`): Ihr Betrag kann noch wachsen, gemeldete Kosten fehlen oft. */
  running: SessionId[]
}

/** Die eigenen Preise für die Oberfläche (`CostData.prices`, `costs.prices`). */
export function ownPricesOf(read: PriceRead): CostData['prices'] {
  return { own: [...read.table.own], invalid: read.invalid, builtInAsOf: PRICES_AS_OF }
}

/** Was eine Session der Liste für die Kosten beiträgt. */
type ListedSession = Pick<
  Session,
  'id' | 'title' | 'status' | 'origin' | 'location' | 'archived' | 'startedFrom' | 'replaces'
>

export interface CostDataInput {
  usage: readonly SessionUsage[]
  book: CostData['book']
  timeZone: string
  board: Pick<WorkflowSnapshot, 'root' | 'features' | 'tickets'>
  epics: readonly WorkflowEpic[]
  epicLinks: EpicSessions
  sessions: readonly ListedSession[]
  prices: PriceRead
  now: Date
}

const RUNNING: ReadonlySet<SessionStatus | undefined> = new Set<SessionStatus>(['running', 'needs-you'])

function costSessionOf(usage: SessionUsage): CostSession {
  const { sessionId, own, subagents, reported, route, transcriptMissing, metrics } = usage
  const session: CostSession = {
    sessionId,
    own: Object.values(own),
    subagents: Object.values(mergeBuckets(...Object.values(subagents))),
    reported,
    route,
    transcriptMissing,
    metrics
  }
  if (usage.startedAt !== undefined) session.startedAt = usage.startedAt
  if (usage.endedAt !== undefined) session.endedAt = usage.endedAt
  if (usage.runtime) session.runtime = usage.runtime
  if (usage.modelTime !== undefined) session.modelTime = usage.modelTime
  if (usage.forkOf) session.forkOf = usage.forkOf
  return session
}

function factsOf(listed: ListedSession): CostSessionFacts {
  const facts: CostSessionFacts = {}
  if (listed.title) facts.title = listed.title
  if (listed.status) facts.status = listed.status
  if (listed.origin) facts.origin = listed.origin
  if (listed.location) facts.location = listed.location
  if (listed.archived) facts.archived = true
  return facts
}

function startedFromOf(sessions: readonly ListedSession[]): StartedFromPairs {
  const pairs: StartedFromPairs = {}
  for (const { id, startedFrom } of sessions) if (startedFrom) pairs[id] = startedFrom
  return pairs
}

/** Die Namen: nur Tickets mit Sessions, alle Features und Epics, die Sessions mit Verbrauch. */
function namesOf(input: CostDataInput, assignment: CostAssignment, listed: Map<string, ListedSession>): CostNames {
  const names: CostNames = { features: {}, tickets: {}, epics: {}, sessions: {} }
  for (const { id, title } of input.board.features) names.features[id] = { title }
  for (const { path, title, number, status } of input.board.tickets)
    if (assignment.tickets[path]) names.tickets[path] = { title, number, status }
  for (const { id, title } of input.epics) names.epics[id] = { title }
  for (const id of assignment.folder) {
    const found = listed.get(id)
    if (found) names.sessions[id] = factsOf(found)
  }
  return names
}

/** Ohne Sessions fällt ein Ticket aus der Zuordnung: Die Seiten zeigen nur Tickets mit Verbrauch. */
function withoutEmptyTickets(assignment: CostAssignment): CostAssignment {
  const tickets = Object.fromEntries(Object.entries(assignment.tickets).filter(([, node]) => node.sessions.length))
  const features = Object.fromEntries(
    Object.entries(assignment.features).map(([id, node]) => [
      id,
      { ...node, tickets: node.tickets.filter((path) => tickets[path]) }
    ])
  )
  return { ...assignment, tickets, features }
}

/** Baut den Stoff ohne `revision`; die gibt, wer ihn verschickt. */
export function costDataOf(input: CostDataInput): Omit<CostData, 'revision'> {
  const listed = new Map(input.sessions.map((one) => [one.id as string, one]))
  const assignment = withoutEmptyTickets(
    assignCosts({
      sessions: input.usage.map(({ sessionId }) => sessionId),
      tickets: input.board.tickets,
      features: input.board.features,
      epics: input.epics,
      epicLinks: input.epicLinks,
      startedFrom: startedFromOf(input.sessions),
      continuations: input.sessions
    })
  )
  return {
    root: input.board.root,
    timeZone: input.timeZone,
    today: dayReader(input.timeZone)(input.now.toISOString()),
    book: input.book,
    prices: ownPricesOf(input.prices),
    sessions: input.usage.map(costSessionOf),
    assignment,
    names: namesOf(input, assignment, listed),
    running: assignment.folder.filter((id) => RUNNING.has(listed.get(id)?.status))
  }
}

/** Je Session die Tickets, Features und Epics, für `CostBook.noteLinks` (kosten/05). */
export function linksOf(assignment: CostAssignment) {
  return Object.fromEntries(
    Object.entries(assignment.sessions).map(([id, { tickets, features, epics }]) => [id, { tickets, features, epics }])
  )
}

/** Eine Session, wie `sumSessions` sie nimmt: mit den Summen von Session und Subagenten zusammen. */
export type CostUsage = CostSession & { buckets: UsageBuckets }

/** Die Sessions nach ID mit ihren Summen, für `sumSessions` (`cost-sum.ts`). */
export function costUsageOf(data: Pick<CostData, 'sessions'>): ReadonlyMap<string, CostUsage> {
  return new Map(
    data.sessions.map((session) => {
      const buckets: UsageBuckets = {}
      for (const bucket of [...session.own, ...session.subagents]) addBucket(buckets, bucket)
      return [session.sessionId, { ...session, buckets }]
    })
  )
}
