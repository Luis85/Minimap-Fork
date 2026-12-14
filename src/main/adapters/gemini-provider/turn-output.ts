/**
 * Valibot-Parser für die NDJSON-Stream-Ausgabe von `agy --output-format stream-json`.
 * Übersetzt `init`, `step_update` und `result` in `TurnEvent` und ordnet Fehlerfälle
 * den geschlossenen `TurnFailureReason`-Werten zu.
 */
import * as v from 'valibot'
import { turnDecisionSchema, type TurnEvent, type TurnFailureReason } from '../../../shared/agent-provider'
import { sessionIdSchema, type SessionId } from '../../../shared/brands'
import { stripVTControlCharacters } from '../../../shared/terminal/vt-control'
import { parsedJson } from '../../../shared/workflow/repo-config'

export type GeminiPrintResult =
  | { exitCode: number; stderr: string }
  | { reason: 'not-installed' | 'timeout' | 'canceled' | 'failed' }

const counter = v.pipe(v.number(), v.integer(), v.minValue(0))
const usageSchema = v.object({ input_tokens: counter, output_tokens: counter })
const envelope = v.object({ event: v.string() })
const initEvent = v.object({ event: v.literal('init'), conversation_id: sessionIdSchema })
const stepUpdateEvent = v.object({
  event: v.literal('step_update'),
  step_update: v.object({
    text_delta: v.optional(v.string()),
    usage: v.optional(usageSchema)
  })
})
const resultPayload = v.object({
  conversation_id: v.optional(sessionIdSchema),
  status: v.string(),
  response: v.optional(v.string(), ''),
  structured_output: v.optional(v.unknown()),
  error: v.optional(v.string()),
  usage: v.optional(usageSchema)
})
const resultEvent = v.object({ event: v.literal('result'), result: resultPayload })

type GeminiResultPayload = v.InferOutput<typeof resultPayload>

const MAX_LINE = 512 * 1024
const MAX_TEXT = 64 * 1024
const MAX_DIAGNOSTIC = 8192

const failure = (reason: TurnFailureReason): TurnEvent => ({ kind: 'failure', reason })

export class GeminiTurnOutput {
  private remaining = ''
  private diagnostic = ''
  private emittedText = 0
  private sawExecution = false
  private bound = false
  private invalid = false
  private final: GeminiResultPayload | undefined

  private readonly session: { kind: 'new' | 'resume'; id: SessionId }
  private readonly emit: (event: TurnEvent) => void

  constructor(session: { kind: 'new' | 'resume'; id: SessionId }, emit: (event: TurnEvent) => void) {
    this.session = session
    this.emit = emit
  }

  read(chunk: string): void {
    const lines = (this.remaining + chunk).split('\n')
    this.remaining = lines.pop() ?? ''
    if (this.remaining.length > MAX_LINE) {
      this.invalid = true
      this.remaining = ''
    }
    for (const line of lines) this.line(line.trim())
  }

  private line(line: string): void {
    if (!line) return
    if (line.length > MAX_LINE) {
      this.invalid = true
      return
    }
    const value = parsedJson(line)
    const header = v.safeParse(envelope, value)
    if (!header.success) {
      this.rememberDiagnostic(line)
      return
    }
    this.decode(header.output.event, value)
  }

  private rememberDiagnostic(line: string): void {
    this.diagnostic = (this.diagnostic + line + '\n').slice(-MAX_DIAGNOSTIC)
  }

  private decode(event: string, value: unknown): void {
    switch (event) {
      case 'init':
        this.handleInit(value)
        break
      case 'step_update':
        this.sawExecution = true
        this.handleStepUpdate(value)
        break
      case 'result':
        this.handleResult(value)
        break
      default:
        break
    }
  }

  private handleInit(value: unknown): void {
    const read = v.safeParse(initEvent, value)
    if (!read.success || this.bound) return
    if (this.session.kind === 'resume' && read.output.conversation_id !== this.session.id) {
      this.invalid = true
      return
    }
    this.bound = true
    this.emit({ kind: 'session-bound', sessionId: read.output.conversation_id })
  }

  private handleStepUpdate(value: unknown): void {
    const read = v.safeParse(stepUpdateEvent, value)
    if (!read.success || this.invalid) return
    const { text_delta, usage } = read.output.step_update
    if (text_delta) {
      const text = text_delta.slice(0, MAX_TEXT - this.emittedText)
      this.emittedText += text.length
      if (text) this.emit({ kind: 'text-delta', text })
    }
    if (usage) {
      this.emit({ kind: 'usage', inputTokens: usage.input_tokens, outputTokens: usage.output_tokens })
    }
  }

  private handleResult(value: unknown): void {
    const read = v.safeParse(resultEvent, value)
    if (!read.success || this.final) {
      this.invalid = true
      return
    }
    this.final = read.output.result
  }

  end(result: GeminiPrintResult): TurnEvent {
    this.line(this.remaining.trim())
    if ('reason' in result) return failure(result.reason)
    if (this.invalid) return failure('invalid-result')
    if (result.exitCode !== 0 || (this.final && this.final.status !== 'SUCCESS')) return this.exitFailure(result)
    return this.success()
  }

  private success(): TurnEvent {
    if (!this.final || this.final.status !== 'SUCCESS') return failure('invalid-result')
    const decision = parseDecision(this.final)
    if (!decision) return failure('invalid-result')
    if (this.final.usage) {
      this.emit({
        kind: 'usage',
        inputTokens: this.final.usage.input_tokens,
        outputTokens: this.final.usage.output_tokens
      })
    }
    return { kind: 'result', decision }
  }

  private exitFailure(result: Extract<GeminiPrintResult, { exitCode: number }>): TurnEvent {
    const combined = stripVTControlCharacters(
      [result.stderr, this.diagnostic, this.final?.error ?? '', this.final?.response ?? ''].join('\n')
    )
    if (this.sessionMissing(combined)) return failure('session-not-found')
    const reason = classifyFailure(combined) ?? (this.sawExecution || this.bound ? 'unclear' : 'failed')
    return failure(reason)
  }

  private sessionMissing(diagnostic: string): boolean {
    if (this.session.kind !== 'resume' || this.bound || this.sawExecution) return false
    return /conversation.*not found|session.*not found|no conversation/i.test(diagnostic)
  }
}

function parseDecision(payload: GeminiResultPayload) {
  const fromStructured = v.safeParse(turnDecisionSchema, payload.structured_output)
  if (fromStructured.success) return fromStructured.output
  if (payload.response) {
    const fromResponse = v.safeParse(turnDecisionSchema, parsedJson(payload.response))
    if (fromResponse.success) return fromResponse.output
  }
  return undefined
}

function classifyFailure(text: string): TurnFailureReason | undefined {
  if (/not signed in|not logged in|agy login|please run .*login|\b401\b|unauthenticated|login expired/i.test(text))
    return 'signed-out'
  if (/\b429\b|rate[\s.-]*limit|quota|RESOURCE_EXHAUSTED/i.test(text)) return 'rate-limited'
  if (/ENOTFOUND|ECONNREFUSED|EAI_AGAIN|could not connect|unable to connect|network is unreachable/i.test(text))
    return 'offline'
  return undefined
}
