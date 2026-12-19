/**
 * Der Verbrauch aus einer Datei, dem Transkript einer Session oder eines ihrer
 * Subagenten (kosten/02). Der Leser gibt die Zeilen stückweise hinein, so wie
 * sie dazukommen; der Stand ist reine Daten, damit das Kostenbuch (kosten/05)
 * ihn speichern und später weiterlesen kann.
 */
import type { SessionId } from '../brands'
import { type CostState, type Route, usageFactsOf } from './usage-line'
import { addBucket, type UsageBuckets } from './usage-sums'

export interface FileUsage {
  buckets: UsageBuckets
  /** Die hier gezählten `message.id`s. Eine ID zählt in der ganzen Umgebung einmal. */
  messageIds: string[]
  /** Erster und letzter Zeitstempel einer Nachricht (ISO 8601). */
  firstAt?: string
  lastAt?: string
  /** Die Arbeitsordner aus `cwd`, jeder einmal. */
  cwds: string[]
  /** `worktree-state.worktreeSession.originalCwd`, jeder einmal. */
  originalCwds: string[]
  /** Die letzte Zeile `cost-state`. */
  cost?: CostState
  /** Die letzte Zeile `api-request-route`. */
  route?: Route
  /** Der Ursprung, wenn die Session eine Abzweigung (`--fork-session`) ist. */
  forkOf?: SessionId
}

export function emptyFileUsage(): FileUsage {
  return { buckets: {}, messageIds: [], cwds: [], originalCwds: [] }
}

/** Was das Lesen einer Datei aus der Umgebung braucht. */
export interface UsageContext {
  /** Alle schon gezählten `message.id`s der Umgebung; neue kommen dazu. */
  seen: Set<string>
  /** Der Kalendertag eines Zeitstempels (`dayReader`). */
  dayOf: (timestamp: string | undefined) => string
}

/**
 * Nimmt ganze Zeilen auf und ändert `usage` dabei. Kaputte Zeilen, unbekannte
 * Felder und Nachrichten ohne `usage` tragen nichts bei.
 */
export function takeUsageLines(usage: FileUsage, text: string, context: UsageContext): void {
  for (const line of text.split('\n')) if (line.trim()) takeLine(usage, line, context)
}

function takeLine(usage: FileUsage, line: string, { seen, dayOf }: UsageContext): void {
  const facts = usageFactsOf(line)
  if (facts.timestamp) stamp(usage, facts.timestamp)
  if (facts.cwd) addOnce(usage.cwds, facts.cwd)
  if (facts.originalCwd) addOnce(usage.originalCwds, facts.originalCwd)
  if (facts.cost) usage.cost = facts.cost
  if (facts.route) usage.route = facts.route
  if (facts.forkOf) usage.forkOf = facts.forkOf
  const answer = facts.answer
  // Eine Antwort steht als eine Zeile je Inhaltsblock da, alle mit derselben `usage`.
  if (!answer || seen.has(answer.messageId)) return
  seen.add(answer.messageId)
  usage.messageIds.push(answer.messageId)
  const { model, requestedModel, effort, tokens } = answer
  addBucket(usage.buckets, {
    model,
    ...(requestedModel === undefined ? {} : { requestedModel }),
    effort,
    day: dayOf(answer.timestamp),
    tokens
  })
}

function stamp(usage: FileUsage, timestamp: string): void {
  const time = Date.parse(timestamp)
  if (Number.isNaN(time)) return
  if (usage.firstAt === undefined || time < Date.parse(usage.firstAt)) usage.firstAt = timestamp
  if (usage.lastAt === undefined || time > Date.parse(usage.lastAt)) usage.lastAt = timestamp
}

function addOnce(list: string[], value: string): void {
  if (!list.includes(value)) list.push(value)
}
