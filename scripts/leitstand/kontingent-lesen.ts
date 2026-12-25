/**
 * Liest Messungen und Kosten aus fremden Antworten: `list_events` und `get_session` der Cloud, `get_usage` von Claude,
 * dazu Codex und Gemini. Übernommen werden nur Fenster, Prozent, Zeiten und Beträge, nie Kennungen oder Zugangsdaten. Was
 * der Leser nicht versteht, steht in `notices` mit einem Grund aus einer festen Liste.
 */
import * as v from 'valibot'
import { claudeWindows, antigravityWindows } from '../../src/main/adapters/quota/parse.ts'
import type { QuotaWindow } from '../../src/shared/provider-quota.ts'
import { asObject, isRecord } from '../../src/shared/util/as-object.ts'
import { textDigest } from '../../src/shared/util/text-digest.ts'
import { parseJson } from './json.ts'
import { type Cost, isAmount, isoOf, type Measurement, measurementSchema, MINUTE, momentOf } from './kontingent.ts'

export type NoticeReason =
  | 'no-json'
  | 'unknown-shape'
  | 'other-kind'
  | 'no-time'
  | 'no-windows'
  | 'unknown-window'
  | 'bad-value'
  | 'unknown-status'
  | 'not-available'
  | 'no-cost'
  | 'empty-page'
  | 'nothing-found'

/** Was in einer Datei nicht zu lesen war; `detail` ist der Name des Fensters, wenn er unverfänglich ist. */
export interface Notice {
  source: string
  reason: NoticeReason
  count: number
  detail?: string
}

export interface QuotaReading {
  measurements: Measurement[]
  costs: Cost[]
  notices: Notice[]
  /** Dateien, zu denen es ältere Ereignisse gibt (`has_more`): mit `before_id` holen, wenn der Anfang fehlt. */
  more: string[]
}

interface ReadOptions {
  /** Wann die Antwort kam, in Millisekunden; `get_usage`, Codex und Gemini nennen selbst keine Zeit. */
  at: number
  /** Name des Abos statt dessen des Anbieters, nötig bei zwei Abos eines Anbieters; gültig nach `measurementSchema`. */
  account?: string
}

/** Kürzel einer Sitzung: wiederzuerkennen, ohne dass ihre Kennung in der Laufdatei steht. */
export const sessionKey = (id: string): string => textDigest(id)

interface Found {
  measure: (
    provider: string,
    part: Pick<Measurement, 'minutes' | 'group' | 'at' | 'used'> & Partial<Measurement>
  ) => void
  cost: (cost: Cost) => void
  notice: (reason: NoticeReason, detail?: string) => void
  more: () => void
  at: string
}

// Leerraum nur in der Zeile: Über Zeilen hinweg dauerte eine Datei aus Leerzeilen quadratisch lange.
const OPENING = /^[ \t\uFEFF]*<other-session [^>\n]*>[^\n]*\n[^\n]*\n/gmu
const CLOSING = /^[ \t]*<\/other-session[^>\n]*>[ \t]*$/gmu

/** Alles JSON einer Datei: im Ganzen, sonst Zeile für Zeile; die Hülle um fremde Sitzungen fällt weg. */
function documents(text: string, found: Found): unknown[] {
  const bare = text.replaceAll('\r\n', '\n').replace(OPENING, '').replace(CLOSING, '')
  if (!bare.trim()) return []
  const whole = parseJson(bare)
  if (whole.problem === undefined) return [whole.value]
  return bare.split('\n').flatMap((line) => {
    if (!line.trim()) return []
    const read = parseJson(line)
    if (read.problem === undefined) return [read.value]
    found.notice('no-json')
    return []
  })
}

/** `list_events` filtert erst nach dem Lesen: Ohne Treffer auf der Seite fehlt `data`, die Marken zum Blättern bleiben. */
const isEmptyPage = (value: Record<string, unknown>): boolean =>
  value['data'] === undefined && typeof value['first_id'] === 'string' && typeof value['last_id'] === 'string'

/** Packt Listen, Werkzeugantworten und Seiten aus, bis einzelne Datensätze übrig sind. */
function records(value: unknown, found: Found): unknown[] {
  if (Array.isArray(value)) return value.flatMap((one) => records(one, found))
  if (!isRecord(value)) return [value]
  if (value['type'] === 'text' && typeof value['text'] === 'string')
    return documents(value['text'], found).flatMap((one) => records(one, found))
  if (value['ccr'] !== undefined) return records(value['ccr'], found)
  return recordsOnPage(value, found)
}

/** Die Datensätze einer Seite von `list_events` oder einer Werkzeugantwort; alles andere ist selbst einer. */
function recordsOnPage(value: Record<string, unknown>, found: Found): unknown[] {
  if (value['has_more'] === true) found.more()
  if (Array.isArray(value['data'])) return records(value['data'], found)
  if (isEmptyPage(value)) {
    found.notice('empty-page')
    return []
  }
  return Array.isArray(value['content']) ? records(value['content'], found) : [value]
}

const WINDOWS = new Map<string, { minutes: number; group?: string }>([
  ['five_hour', { minutes: 300 }],
  ['seven_day', { minutes: 10080 }],
  ['seven_day_opus', { minutes: 10080, group: 'Opus' }],
  ['seven_day_sonnet', { minutes: 10080, group: 'Sonnet' }]
])
/** Nur Namen aus kurzen Wörtern; alles andere könnte eine Kennung sein. */
const shown = (name: string): string | undefined =>
  /^[a-z]{1,12}(?:_[a-z]{1,12}){0,4}$/u.test(name) ? name : undefined

/** Ganze Prozent; 100 heißt voll, darum rundet 99,9 nicht dorthin. */
const whole = (percent: number): number => (percent >= 100 ? 100 : Math.min(99, Math.round(percent)))
const minuteOf = (moment: number): string => isoOf(Math.round(moment / MINUTE) * MINUTE)

/** Sekunden seit 1970, höchstens bis ins Jahr 9999. */
const seconds = v.nullish(v.pipe(v.number(), v.minValue(1), v.maxValue(253_402_300_000)))
const eventWindow = v.object({
  utilization: v.pipe(v.number(), v.finite(), v.minValue(0)),
  resetsAt: seconds,
  status: v.optional(v.unknown())
})
const STATUS: readonly unknown[] = [undefined, null, 'allowed', 'allowed_warning', 'rejected']

/** Heutige Form `unifiedWindows`; die ältere nennt nur das Fenster, das gerade zählt. */
function windowsIn(info: Record<string, unknown>): [string, unknown][] {
  if (isRecord(info['unifiedWindows'])) return Object.entries(info['unifiedWindows'])
  return typeof info['rateLimitType'] === 'string' ? [[info['rateLimitType'], info]] : []
}

function readEventWindow(name: string, raw: unknown, common: { at: string; overage?: true }, found: Found): void {
  const window = WINDOWS.get(name)
  if (!window) return found.notice('unknown-window', shown(name))
  const read = v.safeParse(eventWindow, raw)
  if (!read.success) return found.notice('bad-value', name)
  const { utilization, resetsAt, status } = read.output
  if (!STATUS.includes(status)) found.notice('unknown-status')
  found.measure('Claude', {
    ...window,
    ...common,
    used: whole(utilization * 100),
    ...(resetsAt && { resets: minuteOf(resetsAt * 1000) }),
    ...(status === 'rejected' && { limited: true })
  })
}

function readEvent(info: Record<string, unknown>, time: unknown, found: Found): void {
  const moment = momentOf(time)
  if (moment === undefined) return found.notice('no-time')
  const windows = windowsIn(info)
  if (!windows.length) return found.notice('no-windows')
  const extra = info['isUsingOverage'] === true || info['overageInUse'] === true
  const common = { at: isoOf(moment), ...(extra && { overage: true as const }) }
  for (const [name, raw] of windows) readEventWindow(name, raw, common, found)
}

/** Fenster aus den Lesern der App; deren `reportedAt` kommt von der Uhr und zählt hier nicht. */
function take(provider: string, windows: readonly QuotaWindow[], found: Found): void {
  for (const { minutes, group, used, resetsAt } of windows)
    found.measure(provider, {
      minutes,
      ...(group && { group }),
      at: found.at,
      used: whole(used),
      ...(resetsAt && { resets: minuteOf(resetsAt) })
    })
}

/** Über dem Limit heißt voll. Ein Zeitpunkt ohne Zone hinge am Rechner; so verwirft ihn der Leser der App. */
function forApp(raw: unknown): unknown {
  if (!isRecord(raw)) return raw
  const safe = { ...raw }
  if (typeof safe['utilization'] === 'number') safe['utilization'] = Math.min(100, safe['utilization'])
  if (typeof safe['remaining_fraction'] === 'number')
    safe['remaining_fraction'] = Math.max(0, safe['remaining_fraction'])
  for (const name of ['resets_at', 'reset_time'])
    if (safe[name] && momentOf(safe[name]) === undefined) safe[name] = 'unlesbar'
  return safe
}

function readClaudeUsage(record: Record<string, unknown>, found: Found): void {
  const response = asObject(asObject(record['response'])['response'])
  if (response['rate_limits_available'] === false) return found.notice('not-available')
  if (!isRecord(response['rate_limits'])) return found.notice('unknown-shape')
  const limits = Object.fromEntries(Object.entries(response['rate_limits']).map(([name, raw]) => [name, forApp(raw)]))
  const outer = asObject(record['response'])
  const windows = claudeWindows({ ...record, response: { ...outer, response: { ...response, rate_limits: limits } } })
  take('Claude', windows, found)
  const read = new Set(windows.map(({ minutes }) => minutes))
  for (const [name, raw] of Object.entries(response['rate_limits'])) {
    const window = WINDOWS.get(name)
    if (raw === null) continue
    if (!window || window.group) found.notice('unknown-window', shown(name))
    else if (!read.has(window.minutes)) found.notice('bad-value', name)
  }
}

const codexWindow = v.object({
  windowDurationMins: v.pipe(v.number(), v.integer(), v.minValue(1)),
  usedPercent: v.pipe(v.number(), v.finite(), v.minValue(0)),
  resetsAt: seconds
})

/** Eigener Leser statt `codexWindows`: Der verwirft abgelaufene Fenster nach der Uhr des Rechners. */
function readCodex(result: unknown, found: Found): void {
  const limits = asObject(result)['rateLimits']
  if (!isRecord(limits)) return found.notice('unknown-shape')
  const names = ['primary', 'secondary'].filter((name) => isRecord(limits[name]))
  if (!names.length) return found.notice('no-windows')
  for (const name of names) {
    const read = v.safeParse(codexWindow, limits[name])
    if (!read.success) {
      found.notice('bad-value', name)
      continue
    }
    const { windowDurationMins: minutes, usedPercent, resetsAt } = read.output
    found.measure('Codex', {
      minutes,
      at: found.at,
      used: whole(usedPercent),
      ...(resetsAt && { resets: minuteOf(resetsAt * 1000) })
    })
  }
}

function readGemini(record: Record<string, unknown>, found: Found): void {
  const groups = asObject(asObject(record['command'])['data'])['groups']
  if (!Array.isArray(groups)) return found.notice('unknown-shape')
  const safe = groups.map((group) => {
    const list = asObject(group)['buckets']
    return { ...asObject(group), buckets: Array.isArray(list) ? list.map(forApp) : [undefined] }
  })
  const buckets = safe.flatMap((group) => group.buckets)
  if (!buckets.length) return found.notice('no-windows')
  const windows = antigravityWindows({ command: { data: { groups: safe } } })
  take('Gemini', windows, found)
  for (let left = buckets.length - windows.length; left > 0; left -= 1) found.notice('bad-value')
}

function readSession(record: Record<string, unknown>, found: Found): void {
  const { id, updated_at: updated, external_metadata: metadata } = record
  if (typeof id !== 'string' || !id) return found.notice('unknown-shape')
  const usd = asObject(asObject(metadata)['usage'])['cost_usd']
  if (usd === undefined || usd === null) return found.notice('no-cost')
  if (!isAmount(usd)) return found.notice('bad-value', 'cost_usd')
  const moment = momentOf(updated)
  if (moment === undefined) return found.notice('no-time')
  found.cost({ session: sessionKey(id), at: isoOf(moment), usd: Math.round(usd * 100) / 100 })
}

/** Ereignis oder Nachricht, die nichts mit dem Kontingent zu tun hat. */
const isOtherKind = (record: Record<string, unknown>): boolean =>
  ['type', 'created_at', 'method'].some((name) => typeof record[name] === 'string') || typeof record['id'] === 'number'

type Fields = Record<string, unknown>
const timeOf = (record: Fields): unknown => record['created_at'] ?? record['timestamp']

/** Woran der Leser eine Quelle erkennt, und wer sie liest; der erste Treffer zählt. */
const SOURCES: [is: (record: Fields) => boolean, read: (record: Fields, found: Found) => void][] = [
  [
    (record) => isRecord(record['rate_limit_event']),
    (record, found) => {
      const event = asObject(record['rate_limit_event'])
      const body = asObject(event['internal_anthropic_catchall'] ?? event)
      readEvent(asObject(body['rate_limit_info']), timeOf(record), found)
    }
  ],
  [
    (record) => record['type'] === 'rate_limit_event',
    (record, found) => readEvent(asObject(record['rate_limit_info']), timeOf(record), found)
  ],
  [(record) => record['type'] === 'control_response', readClaudeUsage],
  [(record) => record['id'] === 2 && 'result' in record, (record, found) => readCodex(record['result'], found)],
  [(record) => isRecord(record['command']), readGemini],
  [(record) => isRecord(record['external_metadata']), readSession]
]

function readRecord(record: unknown, found: Found): void {
  if (!isRecord(record)) return found.notice('unknown-shape')
  const source = SOURCES.find(([is]) => is(record))
  if (source) source[1](record, found)
  else found.notice(isOtherKind(record) ? 'other-kind' : 'unknown-shape')
}

/** Liest jede Datei für sich; die Art der Antwort erkennt der Leser selbst, auch gemischt in einer Datei. */
export function readQuota(
  files: readonly { name: string; text: string }[],
  { at, account }: ReadOptions
): QuotaReading {
  const reading: QuotaReading = { measurements: [], costs: [], notices: [], more: [] }
  const amount = () => reading.measurements.length + reading.costs.length + reading.notices.length
  for (const { name: source, text } of files) {
    const known = new Map<string, Notice>()
    const notice: Found['notice'] = (reason, detail) => {
      const key = `${reason} ${detail ?? ''}`
      const same = known.get(key)
      if (same) {
        same.count += 1
        return
      }
      const added: Notice = { source, reason, count: 1, ...(detail && { detail }) }
      known.set(key, added)
      reading.notices.push(added)
    }
    const found: Found = {
      at: isoOf(at),
      measure: (provider, part) => {
        const read = v.safeParse(measurementSchema, { account: account ?? provider, ...part })
        if (read.success) reading.measurements.push(read.output)
        else notice('bad-value')
      },
      cost: (cost) => reading.costs.push(cost),
      more: () => {
        if (!reading.more.includes(source)) reading.more.push(source)
      },
      notice
    }
    const before = amount()
    for (const one of documents(text, found)) for (const record of records(one, found)) readRecord(record, found)
    if (amount() === before) found.notice('nothing-found')
  }
  return reading
}
