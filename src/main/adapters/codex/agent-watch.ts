/**
 * Was der App Server während eines Agenten-Turns meldet (agent-inbox/17). Anfragen an einen Menschen beantwortet
 * niemand: Minimap lehnt sie ab, lässt den Turn auslaufen und beendet ihn mit `permission-required`.
 */
import * as v from 'valibot'
import type { TurnEvent, TurnFailureReason } from '../../../shared/agent-provider'
import type { LimitReport } from '../../../shared/provider-quota'
import { asObject } from '../../../shared/util/as-object'
import { failure, type TurnEvents } from '../turn-events'
import { turnReason } from './agent-thread'
import { readableText, readDecision } from './decision-text'
import { classify, type Message, type Rpc } from './rpc'

const tokens = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const usage = v.object({ last: v.object({ inputTokens: tokens, outputTokens: tokens }) })
const finished = v.object({ id: v.string(), status: v.string(), error: v.nullish(v.unknown()) })
const answer = v.object({ type: v.literal('agentMessage'), text: v.string() })
const delta = v.object({ itemId: v.string(), delta: v.string() })
const windows = v.object({
  rateLimits: v.object({ primary: v.nullish(v.unknown()), secondary: v.nullish(v.unknown()) })
})
const usedUp = v.object({
  usedPercent: v.pipe(v.number(), v.minValue(100)),
  resetsAt: v.pipe(v.number(), v.minValue(1))
})

/** Anfragen mit der Antwort `decline`; die nach weiteren Rechten kennt keine Ablehnung und wird zurückgewiesen. */
const DECLINABLE = ['item/commandExecution/requestApproval', 'item/fileChange/requestApproval']

/** Der Turn ist zu Ende (`turn`) oder die Verbindung (`lost`). */
export type WatchedEnd = 'turn' | 'lost'

/** Codex erreichte den Dienst nicht: Verbindungsfehler ohne Antwort eines Servers. */
function offline(error: unknown): boolean {
  const info = asObject(asObject(error)['codexErrorInfo'])
  const failed = info['httpConnectionFailed'] ?? info['responseStreamConnectionFailed']
  return failed !== undefined && typeof asObject(failed)['httpStatusCode'] !== 'number'
}

const failureOf = (error: unknown): TurnFailureReason => (offline(error) ? 'offline' : turnReason(classify(error)))

export function watchTurn(events: Pick<TurnEvents, 'emit' | 'text'>, now: () => number) {
  let rpc: Pick<Rpc, 'send'> | undefined
  let threadId: string | undefined
  let denied = false
  let last: string | undefined
  let turn: v.InferOutput<typeof finished> | undefined
  let until = 0
  let settle: (end: WatchedEnd) => void = () => undefined
  const ended = new Promise<WatchedEnd>((resolve) => {
    settle = resolve
  })
  const sum = { inputTokens: 0, outputTokens: 0 }
  const readers = new Map<string, (delta: string) => string>()

  /** Auch Anfragen von Unteragenten des Turns, die einen eigenen Thread haben. */
  function decline({ id, method }: Message): boolean {
    if (!method.endsWith('/requestApproval')) return false
    if (!denied) events.emit({ kind: 'permission-required' })
    denied = true
    return DECLINABLE.includes(method) && !!rpc?.send({ id, result: { decision: 'decline' } })
  }

  function limits(params: unknown) {
    const read = v.safeParse(windows, params)
    if (!read.success) return
    const { primary, secondary } = read.output.rateLimits
    const full = [primary, secondary].flatMap((item) => (v.is(usedUp, item) ? [item.resetsAt * 1000] : []))
    until = Math.max(0, ...full)
  }

  function show(params: unknown) {
    const read = v.safeParse(delta, params)
    if (!read.success) return
    const { itemId, delta: text } = read.output
    const reader = readers.get(itemId) ?? readableText()
    readers.set(itemId, reader)
    events.text(reader(text))
  }

  function notice(method: string, params: Record<string, unknown>) {
    if (method === 'item/agentMessage/delta') return show(params)
    if (method === 'item/completed') {
      if (v.is(answer, params['item'])) last = params['item'].text
    } else if (method === 'thread/tokenUsage/updated') {
      const read = v.safeParse(usage, params['tokenUsage'])
      if (!read.success) return
      sum.inputTokens += read.output.last.inputTokens
      sum.outputTokens += read.output.last.outputTokens
    } else if (method === 'turn/completed') {
      const read = v.safeParse(finished, params['turn'])
      if (!read.success) return
      turn = read.output
      settle('turn')
    }
  }

  function limit(error: unknown): LimitReport | undefined {
    const at = now()
    if (!error) return { limited: false, at }
    // Nur das Kontingent sperrt das Konto; zu viele Anfragen auf einmal vergehen von selbst.
    if (asObject(error)['codexErrorInfo'] !== 'usageLimitExceeded') return undefined
    return { limited: true, at, ...(until > at && { until }) }
  }

  return {
    ended,
    observe(message: Message | null): boolean {
      if (!message) {
        settle('lost')
        return true
      }
      const { id, method, params } = message
      // Was hier niemand beantwortet, weist `rpc.ts` zurück; sonst wartete der Turn bis zu seiner Frist.
      if (id !== undefined) return decline(message)
      if (method === 'account/rateLimits/updated') limits(params)
      else if (threadId !== undefined && params['threadId'] === threadId) notice(method, params)
      return true
    },
    /** Ab jetzt zählt nur dieser Thread. */
    follow(thread: string, connection: Pick<Rpc, 'send'>) {
      threadId = thread
      rpc = connection
    },
    /** Das Ende des Turns, nachdem `ended` `turn` gemeldet hat; `undefined`: unterbrochen. */
    outcome(): TurnEvent | undefined {
      if (!turn || turn.status === 'interrupted') return undefined
      if (sum.inputTokens || sum.outputTokens) events.emit({ kind: 'usage', ...sum })
      const reported = limit(turn.error)
      const known = reported && { limit: reported }
      if (turn.error || turn.status !== 'completed') return { kind: 'failure', reason: failureOf(turn.error), ...known }
      if (denied) return failure('permission-required')
      const decision = readDecision(last)
      return decision ? { kind: 'result', decision, ...known } : failure('invalid-result')
    }
  }
}
