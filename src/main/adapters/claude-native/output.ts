import { claudeLimit } from '../provider-quota'
import { createMeter } from './meter'
import * as v from 'valibot'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { SessionId } from '../../../shared/brands'
import { isCallStop } from '../../../shared/cli-calls/types'
import type { NativePrintResult } from './request'
import type { NativeReason } from '../../../shared/sessions/native-values'
import { activities, type Discard, type OutputHooks } from './activities'
import { faults } from './fault'
import { messages } from './messages'
import { contextUsage } from './context-usage'
import { outputLines } from './output-lines'

/** So lang darf eine Antwort zwischen zwei Werkzeugen sein, und so lang alle eines Laufs zusammen. */
const replyLimit = 256 * 1024
const runLimit = 4 * 1024 * 1024
/** Jedes Stück Text ist eine Zeile: Ein langer Lauf hat Zehntausende, ein entgleister hört hier auf. */
const lineCount = 500_000
const header = v.object({ type: v.string(), subtype: v.optional(v.string()), session_id: v.optional(v.string()) })
const tokens = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const final = v.object({
  modelUsage: v.optional(v.unknown()),
  is_error: v.boolean(),
  usage: v.optional(v.fallback(v.optional(v.looseObject({ input_tokens: tokens, output_tokens: tokens })), undefined)),
  total_cost_usd: v.optional(v.fallback(v.optional(v.pipe(v.number(), v.finite(), v.minValue(0))), undefined)),
  error: v.optional(v.unknown()),
  subtype: v.string(),
  result: v.optional(v.string()),
  permission_denials: v.optional(v.array(v.unknown()), [])
})
type Outcome =
  | { kind: 'completed' }
  | { kind: 'interrupted' }
  | { kind: 'connection-lost' }
  | { kind: 'failed'; reason: NativeReason; reusable: boolean; until?: number }

function failure(result: v.InferOutput<typeof final>): NativeReason {
  if (result.result?.trim() === 'Failed to authenticate: OAuth session expired and could not be refreshed')
    return 'expired'
  if (result.error === 'authentication_failed') return 'signed-out'
  if (
    result.error === 'rate_limit' ||
    result.error === 'billing_error' ||
    /^(?:You've hit your limit|API Error: 429\b)/.test(result.result?.trim() ?? '')
  )
    return 'rate-limited'
  return 'failed'
}
/** Ein Parser je Prozess. Erst eine bestätigte Bindung erlaubt Text, erst das Prozessende einen Abschluss. */
export function readOutput(id: SessionId, send: (text: string) => void, stop: () => void, extra?: OutputHooks) {
  let bound = false
  let invalid: Discard | undefined
  let finalResult: v.InferOutput<typeof final> | undefined
  const lines = outputLines()
  let count = 0
  let limit: ReturnType<typeof claudeLimit>
  let streamed = 0
  let answer = 0
  const fault = faults()
  const actions = activities(extra, fault)
  const meter = createMeter()
  const context = contextUsage(extra?.usage, extra?.compacted, meter.observe)
  let pondered = 0
  const content = messages(actions, delta, context, fault, reasoning)

  function invalidate(reason: Discard) {
    invalid ??= reason
    stop()
  }
  function lost(reason: Discard): Outcome {
    const at = reason === 'stream' || reason === 'message' ? fault.first() : undefined
    if (at) extra?.discarded?.(reason, at)
    else extra?.discarded?.(reason)
    return { kind: 'connection-lost' }
  }
  /** Minimap brach selbst ab, und der Prozess ist beendet: Der Ausgang ist bekannt, der Chat geht weiter. */
  function cutOff(reason: 'limit' | 'silent'): Outcome {
    extra?.discarded?.(reason)
    return { kind: 'failed', reason: reason === 'limit' ? 'output-limit' : 'timeout', reusable: true }
  }
  function delta(text: string) {
    if (!text) return
    streamed += text.length
    answer += text.length
    if (answer > replyLimit || streamed > runLimit) return invalidate('limit')
    for (let i = 0; i < text.length; i += 100000) send(text.slice(i, i + 100000))
  }
  /** Dieselbe Grenze wie der Antworttext; darüber hinaus fällt die Überlegung weg, der Lauf geht weiter. */
  function reasoning(text: string, redacted?: true) {
    const hook = extra?.reasoning
    if (!hook) return
    if (!text) return redacted ? hook('', true) : hook('')
    const kept = text.slice(0, Math.max(0, replyLimit - pondered))
    pondered += kept.length
    for (let i = 0; i < kept.length; i += 100000) hook(kept.slice(i, i + 100000))
  }
  function initialize(data: unknown, key: string | undefined) {
    if (bound || key !== id || !actions.initialize(data)) return invalidate('init')
    bound = true
    extra?.initialized()
  }
  function finish(data: unknown) {
    const result = v.safeParse(final, data)
    if (!result.success) return invalidate('result')
    finalResult = result.output
    extra?.result?.()
    if (!actions.settle(finalResult.permission_denials, finalResult.is_error)) return invalidate('open-tool')
    context.result(data)
  }
  function payload(data: unknown, type: string) {
    if (type === 'result') return finish(data)
    if (type === 'user') answer = 0
    const accepted = type === 'stream_event' ? content.stream(data) : content.accept(data, type === 'user')
    if (!accepted) invalidate(type === 'stream_event' ? 'stream' : 'message')
  }
  function system(data: unknown, subtype: string | undefined, key: string | undefined) {
    if (subtype === 'init') return initialize(data, key)
    if (!bound || finalResult || key !== id) return
    if (subtype === 'permission_denied') actions.denied(data)
    if (subtype === 'compact_boundary') context.compact(data)
  }
  /** Die jüngste Meldung gilt: Lief der Turn danach weiter, hebt sie eine Ablehnung auf (mehrere-konten/10). */
  function quota(data: unknown) {
    limit = claudeLimit(data) ?? limit
    extra?.quota?.(data)
  }
  function parse(line: string) {
    const data = parsedJson(line)
    const read = v.safeParse(header, data)
    if (!read.success) return invalidate('line')
    const { type, subtype, session_id } = read.output
    if (session_id !== undefined && session_id !== id) return invalidate('session')
    if (type === 'control_request' || type === 'control_cancel_request')
      return extra ? extra.control(data) : invalidate('control')
    if (type === 'system') return system(data, subtype, session_id)
    if (type === 'rate_limit_event' && bound) return quota(data)
    if (!['stream_event', 'assistant', 'user', 'result'].includes(type)) return
    if (!bound || finalResult || session_id !== id) return invalidate('order')
    payload(data, type)
  }
  function read(part: string) {
    if (invalid) return
    const complete = lines.read(part)
    if (!complete) return invalidate('limit')
    for (const line of complete) {
      if (invalid) return
      if (++count > lineCount) return invalidate('limit')
      if (line.trim()) parse(line)
    }
  }
  function end(result: NativePrintResult): Outcome {
    if (actions.blocked() && 'reason' in result && result.reason === 'canceled') {
      return { kind: 'failed', reason: 'permission-required', reusable: true }
    }
    const isOver = !('reason' in result) || result.reason === 'canceled'
    if (invalid === 'silent' && finalResult && isOver) {
      // Die Antwort ist da; nur der Prozess endete nicht, etwa weil ein Befehl im Hintergrund seine Ausgabe offen hält.
      invalid = undefined
      return confirmed(finalResult, 0)
    }
    if ((invalid === 'limit' || invalid === 'silent') && isOver) return cutOff(invalid)
    if (invalid) return lost(invalid)
    if ('reason' in result) return stopped(result.reason)
    if (lines.open()) read('\n')
    if (invalid === 'limit') return cutOff(invalid)
    if (invalid || !finalResult) return lost(invalid ?? 'no-result')
    return confirmed(finalResult, result.exitCode)
  }
  /** Ohne Ausgabe beendet; ein Grund des Startdiensts (cli-aufrufe/08): Es lief nichts, nach einer Änderung wiederholbar. */
  function stopped(reason: Extract<NativePrintResult, { reason: unknown }>['reason']): Outcome {
    if (reason === 'canceled') return { kind: 'interrupted' }
    return isCallStop(reason) ? { kind: 'failed', reason, reusable: true } : lost('process')
  }
  function confirmed(response: v.InferOutput<typeof final>, exitCode: number): Outcome {
    if (response.usage)
      extra?.consumption?.(
        response.usage.input_tokens,
        response.usage.output_tokens,
        response.total_cost_usd,
        meter.report(response)
      )
    if (denied(response.permission_denials)) return { kind: 'failed', reason: 'permission-required', reusable: !!extra }
    // Nach dem Limit eines einzelnen Modells kann der Turn mit einem anderen gelungen sein.
    if (response.is_error || (limit?.limited && !limit.model)) return failed(response)
    if (exitCode !== 0 || response.subtype !== 'success') return lost('exit')
    if (!content.answered() && response.result) delta(response.result)
    if (invalid === 'limit') return cutOff(invalid)
    return (streamed || actions.last()) && !invalid ? { kind: 'completed' } : lost(invalid ?? 'empty')
  }
  /** Eine Ablehnung wegen des Limits ist der Grund, auch wenn das Ergebnis ihn nicht nennt. */
  function failed(response: v.InferOutput<typeof final>): Outcome {
    const reason = limit?.limited ? 'rate-limited' : failure(response)
    return { kind: 'failed', reason, reusable: true, ...(limit?.until !== undefined && { until: limit.until }) }
  }
  function denied(denials: unknown[]) {
    return actions.last() === 'declined' || (denials.length > 0 && actions.last() !== 'completed')
  }
  return {
    read,
    end,
    working: actions.working,
    hasBackground: actions.hasBackground,
    silent: () => invalidate('silent')
  }
}
