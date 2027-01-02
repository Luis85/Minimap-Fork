/**
 * Die Teile des Lesens für die Kennzahlen (kosten/12). Jeder Teil liest mit
 * eigenem, nachsichtigem Schema nur die Felder, die er zählt; Valibot lässt
 * alle anderen Felder einer Zeile weg. Kopierte Zeilen einer Abzweigung und
 * Antworten anderer Dateien kommen hier nicht an (Regeln aus kosten/02).
 */
import * as v from 'valibot'
import { shownToolName } from '../agent-api/session-tools'
import { safeToolName, type ToolStat } from '../costs/tool-stats'
import { orUndefined } from '../util/lenient'
import { MARKERS, type Json } from './transcript-lines'
import type { UsageFacts } from './usage-line'
import { addCount, type FileMetrics } from './usage-metrics'
import { UNKNOWN } from './usage-sums'

/** Was ein Teil von einer Zeile bekommt. */
interface MetricLine {
  json: Json
  facts: UsageFacts
}

type MetricPart = (metrics: FileMetrics, line: MetricLine, dayOf: (timestamp: string | undefined) => string) => void

const text = orUndefined(v.string())
const count = orUndefined(v.pipe(v.number(), v.minValue(0)))
const blocks = orUndefined(v.array(v.unknown()))

/** Werkzeuge, die Dateien ändern; NotebookEdit nennt den Pfad `notebook_path`. */
const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])

const assistantSchema = v.object({ type: v.literal('assistant'), message: v.object({ content: blocks }) })
const toolId = v.pipe(
  v.string(),
  v.regex(/^[a-zA-Z0-9_.:-]{1,256}$/),
  v.check((id) => !Object.hasOwn(Object.prototype, id))
)
export const toolUseSchema = v.object({
  type: v.literal('tool_use'),
  id: toolId,
  name: v.pipe(v.string(), v.nonEmpty()),
  // Aus operation wird nur der im Katalog bekannte Werkzeugname übernommen.
  input: orUndefined(v.object({ file_path: text, notebook_path: text, skill: text, operation: text }))
})

/** Nur vollständige Zeitstempel mit Zeitzone eignen sich zum Messen einer Dauer. */
export function toolInstant(timestamp: string | undefined): number | undefined {
  if (!timestamp || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/.test(timestamp))
    return undefined
  const ms = Date.parse(timestamp)
  return Number.isFinite(ms) ? ms : undefined
}

/** Werkzeugaufrufe und Skills, jeder Aufruf auch über mehrere Lesestücke hinweg einmal. */
const toolUsePart: MetricPart = (metrics, { json, facts }, dayOf) => {
  const line = v.safeParse(assistantSchema, json)
  if (!line.success) return
  for (const block of line.output.message.content ?? []) {
    const use = v.safeParse(toolUseSchema, block)
    if (!use.success) continue
    const { id } = use.output
    if (metrics.pending[id] || metrics.analysis?.settled[id]) continue
    recordUse(metrics, use.output, facts.timestamp, dayOf)
  }
}

/** Der Aufruf zählt sofort. Pfad, Fehler und gemessene Zeit warten auf das passende Ergebnis. */
function recordUse(
  metrics: FileMetrics,
  { id, name, input }: v.InferOutput<typeof toolUseSchema>,
  timestamp: string | undefined,
  dayOf: (timestamp: string | undefined) => string
): void {
  addCount(metrics.tools, name)
  if (name === 'Skill') addCount(metrics.skills, input?.skill || UNKNOWN)
  const path = EDIT_TOOLS.has(name) ? input?.file_path || input?.notebook_path : undefined
  const startedMs = toolInstant(timestamp)
  const day = startedMs === undefined ? '' : dayOf(timestamp)
  const statKey = countCall(metrics, day, toolStatName(name, input))
  metrics.pending[id] = { name, statKey, ...(path ? { path } : {}), ...(startedMs !== undefined ? { startedMs } : {}) }
}

/** Dieselbe Benennung in Tageswerten und der optionalen Einzelansicht. */
export function toolStatName(name: string, input: unknown): string {
  return safeToolName(shownToolName(name, input))
}

/** Der Schlüssel verbindet auch nach einem Neustart das Ergebnis mit dem Tag des Aufrufs. */
function countCall(metrics: FileMetrics, day: string, name: string): string {
  metrics.analysis ??= { stats: {}, settled: {} }
  const key = day + ':' + name
  const stat = (metrics.analysis.stats[key] ??= {
    name,
    day,
    calls: 0,
    succeeded: 0,
    failed: 0,
    timed: 0,
    durationMs: 0
  })
  stat.calls += 1
  return key
}

const duration = orUndefined(v.pipe(v.number(), v.safeInteger(), v.minValue(0)))
const userSchema = v.object({
  type: v.literal('user'),
  message: v.object({ content: blocks }),
  toolUseResult: orUndefined(v.object({ durationMs: duration }))
})
export const toolResultSchema = v.object({
  type: v.literal('tool_result'),
  tool_use_id: toolId,
  is_error: orUndefined(v.boolean()),
  durationMs: duration
})

function finish(stat: ToolStat, error: boolean | undefined, elapsed: number | undefined): void {
  if (error === true) stat.failed += 1
  if (error === false) stat.succeeded += 1
  if (elapsed !== undefined && elapsed >= 0 && Number.isSafeInteger(stat.durationMs + elapsed)) {
    stat.timed += 1
    stat.durationMs += elapsed
  }
}

/** Fehler je Werkzeug und geänderte Pfade. Nur ein einzelner Block darf die Dauer der Zeile übernehmen. */
const toolResultPart: MetricPart = (metrics, { json, facts }) => {
  const line = v.safeParse(userSchema, json)
  if (!line.success) return
  const content = line.output.message.content ?? []
  const reported = content.length === 1 ? line.output.toolUseResult?.durationMs : undefined
  for (const block of content) {
    const result = v.safeParse(toolResultSchema, block)
    if (!result.success) continue
    recordResult(metrics, result.output, facts.timestamp, result.output.durationMs ?? reported)
  }
}

function recordResult(
  metrics: FileMetrics,
  result: v.InferOutput<typeof toolResultSchema>,
  timestamp: string | undefined,
  reported: number | undefined
): void {
  const { tool_use_id: id, is_error: error } = result
  if (metrics.analysis?.settled[id]) return
  const call = metrics.pending[id]
  // Ein Ergebnis ohne `is_error` zählt den Pfad (kosten/12), der Erfolg bleibt aber offen (kosten/26).
  if (error === true) addCount(metrics.failedTools, call?.name ?? UNKNOWN)
  else if (call?.path && !metrics.changedPaths.includes(call.path)) metrics.changedPaths.push(call.path)
  if (!call) return
  delete metrics.pending[id]
  if (!metrics.analysis) return
  metrics.analysis.settled[id] = true
  const stat = call.statKey && metrics.analysis.stats[call.statKey]
  if (stat) finish(stat, error, reported ?? elapsedMs(call.startedMs, timestamp))
}

/** Gleiche Zeitstempel können vom gemeinsamen Schreiben mehrerer Zeilen stammen. */
function elapsedMs(start: number | undefined, timestamp: string | undefined): number | undefined {
  const end = toolInstant(timestamp)
  return end !== undefined && start !== undefined && end > start ? end - start : undefined
}

const promptSchema = v.object({
  type: v.literal('user'),
  isSidechain: orUndefined(v.boolean()),
  isMeta: orUndefined(v.boolean()),
  isCompactSummary: orUndefined(v.boolean()),
  isVisibleInTranscriptOnly: orUndefined(v.boolean()),
  origin: orUndefined(v.object({ kind: text })),
  message: v.object({ content: orUndefined(v.unknown()) })
})

/**
 * Einschübe, die Claude Code als Eingabe einträgt, ohne dass der Nutzer dem
 * Modell etwas schrieb: Ausgaben lokaler Befehle, `!`-Befehle, Meldungen.
 * Ein Befehl mit `/` (`<command-name>`) ist getippt und zählt als Prompt.
 */
const NOT_TYPED = /^<(local-command-[a-z]+|bash-input|bash-stdout|bash-stderr|task-notification|system-reminder)>/

/**
 * Prompts: Eingaben mit Text des Nutzers. Nicht dazu zählen Werkzeug-
 * Ergebnisse, Meta-Zeilen, Zusammenfassungen einer Verdichtung, Zeilen von
 * Subagenten, Meldungen anderer Sessions (`origin.kind` ≠ `human`), Einschübe
 * und die Marke eines Abbruchs. Vom Text wird nur der Anfang geprüft.
 */
const promptPart: MetricPart = (metrics, { json }) => {
  const line = v.safeParse(promptSchema, json)
  if (!line.success) return
  const entry = line.output
  if (entry.isSidechain || entry.isMeta || entry.isCompactSummary || entry.isVisibleInTranscriptOnly) return
  if (entry.origin?.kind !== undefined && entry.origin.kind !== 'human') return
  if (typedTexts(entry.message.content).some(isTyped)) metrics.prompts += 1
}

/** Die Texte einer Eingabe; mit einem Werkzeug-Ergebnis darin keine. */
function typedTexts(content: unknown): string[] {
  if (typeof content === 'string') return [content]
  if (!Array.isArray(content)) return []
  const kinds = content.map((block: unknown) => v.safeParse(blockKindSchema, block))
  if (kinds.some((kind) => kind.success && kind.output.type === 'tool_result')) return []
  return kinds.flatMap((kind) => (kind.success && kind.output.type === 'text' ? [kind.output.text ?? ''] : []))
}

const blockKindSchema = v.object({ type: text, text })

function isTyped(typed: string): boolean {
  const start = typed.trimStart()
  return start !== '' && !NOT_TYPED.test(start) && !MARKERS.test(start.trimEnd())
}

const systemSchema = v.object({
  type: v.literal('system'),
  subtype: text,
  durationMs: count,
  compactMetadata: orUndefined(v.object({ trigger: text }))
})

/** Turns mit ihrer Dauer und Verdichtungen je Auslöser. */
const systemPart: MetricPart = (metrics, { json }) => {
  const line = v.safeParse(systemSchema, json)
  if (!line.success) return
  const { subtype, durationMs, compactMetadata } = line.output
  if (subtype === 'turn_duration') {
    metrics.turns += 1
    metrics.turnMs += durationMs ?? 0
  } else if (subtype === 'compact_boundary') addCount(metrics.compactions, compactMetadata?.trigger || UNKNOWN)
}

const prLinkSchema = v.object({
  type: v.literal('pr-link'),
  prNumber: v.pipe(v.number(), v.integer(), v.minValue(0)),
  prUrl: v.pipe(v.string(), v.nonEmpty()),
  prRepository: text
})

/** Verknüpfte Pull Requests; Claude Code schreibt dieselbe Zeile oft. */
const prLinkPart: MetricPart = (metrics, { json }) => {
  const line = v.safeParse(prLinkSchema, json)
  if (!line.success) return
  const { prNumber, prUrl, prRepository } = line.output
  if (metrics.prs.some((pr) => pr.url === prUrl)) return
  metrics.prs.push({ number: prNumber, url: prUrl, ...(prRepository ? { repository: prRepository } : {}) })
}

const worktreeSchema = v.object({
  type: v.literal('worktree-state'),
  // `null`, wenn die Session den Worktree verlässt.
  worktreeSession: orUndefined(v.object({ worktreePath: text }))
})

/** Ob die Session in einem Worktree lief, und wo. */
const worktreePart: MetricPart = (metrics, { json }) => {
  const line = v.safeParse(worktreeSchema, json)
  const session = line.success ? line.output.worktreeSession : undefined
  if (!session) return
  metrics.worktree = true
  const path = session.worktreePath
  if (path && !metrics.worktreePaths.includes(path)) metrics.worktreePaths.push(path)
}

const costStateSchema = v.object({
  type: v.literal('cost-state'),
  totalLinesAdded: count,
  totalLinesRemoved: count,
  totalToolDuration: count,
  totalAPIDurationWithoutRetries: count
})

/** Zeilen und Zeiten aus der letzten `cost-state`, die auch kosten/02 gilt. */
const reportedPart: MetricPart = (metrics, { json, facts }) => {
  const line = facts.cost ? v.safeParse(costStateSchema, json) : undefined
  if (!line?.success) return
  const { totalLinesAdded, totalLinesRemoved, totalToolDuration, totalAPIDurationWithoutRetries } = line.output
  const reported: FileMetrics['reported'] = {}
  if (totalLinesAdded !== undefined) reported.linesAdded = totalLinesAdded
  if (totalLinesRemoved !== undefined) reported.linesRemoved = totalLinesRemoved
  if (totalToolDuration !== undefined) reported.toolMs = totalToolDuration
  if (totalAPIDurationWithoutRetries !== undefined) reported.apiMsWithoutRetries = totalAPIDurationWithoutRetries
  metrics.reported = reported
}

/** Die Teile von kosten/12. Websuchen und Abrufe zählt schon kosten/02 in den Tokens (`webSearch`, `webFetch`). */
export const METRIC_PARTS: readonly MetricPart[] = [
  toolUsePart,
  toolResultPart,
  promptPart,
  systemPart,
  prLinkPart,
  worktreePart,
  reportedPart
]
