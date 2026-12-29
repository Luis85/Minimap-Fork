import type { NativeEntry } from '../../../ports/native-history'
import { maskText } from '../../../../shared/util/mask-secrets'
import { incomingTokens } from '../../../../shared/sessions/native-meter'
import { runCosts } from '../../../../shared/sessions/native-cost'
import { logLimit, summary, nativeTurn, type TurnRow, type TurnSnapshot } from '../../../../shared/harness/turns'
type Entry = NativeEntry['conversation']['history'][number]
export interface Indexed {
  entry: Entry
  session: NativeEntry
  ordinal: number
}
interface Costed extends Indexed {
  /** Was dieser Lauf allein gekostet hat. */
  cost: ReturnType<typeof runCosts>[number]
}
function metrics({ entry, cost }: Costed) {
  const start = entry.events.find((e) => e.kind === 'started')
  const usage = entry.events.findLast((e) => e.kind === 'usage')
  const end = entry.events.findLast((e) => ['completed', 'interrupted', 'failed'].includes(e.kind))
  const at = end && entry.observed?.[end.sequence]
  const duration = at != null && entry.submittedAt != null && at >= entry.submittedAt ? at - entry.submittedAt : null
  const failures = entry.events.filter((e) => e.kind === 'tool' && e.tool.status === 'failed').length
  return {
    duration,
    tokens: usage ? incomingTokens(usage) + usage.outputTokens : null,
    cost: cost.costUSD ?? null,
    model: start?.config.model ?? '',
    failures
  }
}
function rowOf(indexed: Costed): TurnRow {
  const { entry, session, ordinal } = indexed
  const { snapshot } = session.conversation
  const active = snapshot.phase === 'active' && ordinal === session.conversation.history.length
  return {
    key: JSON.stringify([snapshot.sessionId, entry.commandId]),
    session: snapshot.sessionId,
    provider: snapshot.providerId,
    ordinal,
    metrics: metrics(indexed),
    at: entry.submittedAt ?? null,
    ...summary(entry.events, active)
  }
}
function pathLabel(ref: Extract<NonNullable<Entry['references']>[number], { entry: string }>) {
  return ref.kind === 'lines' ? ref.entry + ' · ' + ref.from + '–' + ref.to : ref.entry
}
function describe(entry: Entry) {
  return (entry.references ?? []).map((ref) => {
    if ('entry' in ref) return pathLabel(ref)
    if (ref.kind === 'attachment') return ref.name
    if (ref.kind === 'skill') return ref.id
    return ref.kind
  })
}
function ordered(a: Indexed, b: Indexed) {
  if (a.session === b.session) return b.ordinal - a.ordinal
  const left = a.entry.submittedAt ?? 0,
    right = b.entry.submittedAt ?? 0
  return right - left || (b.session.lastActivity ?? 0) - (a.session.lastActivity ?? 0) || b.ordinal - a.ordinal
}
interface TurnsInput {
  session?: string
  key?: string
  through?: number
  rowsOnly?: boolean
}
/** Ohne `session` alle, die nicht im Archiv liegen. */
const asked = ({ conversation, archived }: NativeEntry, { session }: TurnsInput) =>
  session ? conversation.snapshot.sessionId === session : !archived
/** Bis zu welchem Zug eine Session zählt. */
function endOf({ conversation: { history } }: NativeEntry, { session, through }: TurnsInput) {
  return session ? Math.min(through ?? history.length, history.length) : history.length
}
/** Die letzten Züge vor `end`, soweit sie noch in die Liste passen. */
function lastOf(session: NativeEntry, end: number): Costed[] {
  const { snapshot, history } = session.conversation
  const costs = runCosts(snapshot.providerId, history)
  const from = Math.max(0, end - logLimit)
  return history
    .slice(from, Math.max(from, end))
    .map((entry, at) => ({ session, entry, ordinal: from + at + 1, cost: costs[from + at]! }))
}
function detailOf(row: TurnRow, { entry, cost }: Costed) {
  const detail = nativeTurn(row, entry.prompt, describe(entry), entry.events, entry.observed)
  detail.costUSD = cost.costUSD
  if (detail.meter) detail.meter = { ...detail.meter, models: cost.models }
  if (entry.promptPrefix) detail.prefix = maskText(entry.promptPrefix)
  return detail
}
/** Nur die Darstellung des gewählten Zugs verlässt den Hauptprozess. Kein Abo, keine Übernahme der Session. */
export function readTurns(sessions: NativeEntry[], input: TurnsInput): TurnSnapshot {
  const entries: Costed[] = []
  let total = 0
  for (const session of sessions.filter((one) => asked(one, input))) {
    const end = endOf(session, input)
    total += end
    entries.push(...lastOf(session, end))
  }
  const recent = entries.sort(ordered).slice(0, logLimit)
  const rows = recent.map(rowOf)
  const more = total > rows.length
  if (input.rowsOnly) return { rows, detail: null, more }
  const index = input.key ? rows.findIndex((row) => row.key === input.key) : 0
  const chosen = recent[index]
  return { rows, detail: chosen ? detailOf(rows[index]!, chosen) : null, more }
}
