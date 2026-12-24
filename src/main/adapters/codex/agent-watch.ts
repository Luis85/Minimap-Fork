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
import { readableText, readDecision } from '../decision-text'
import { classify, connectionError, type Message, type Rpc } from './rpc'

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

const FILE_CHANGE = 'item/fileChange/requestApproval'
const decision = { decision: 'decline' }
/** Anfragen mit ihrer Ablehnung; die nach weiteren Rechten kennt keine und wird zurückgewiesen. */
const DECLINED: Readonly<Record<string, object>> = {
  'item/commandExecution/requestApproval': decision,
  [FILE_CHANGE]: decision,
  'mcpServer/elicitation/request': { action: 'decline', content: null, _meta: null }
}
/** Ein Ordnerwerkzeug wies einen Pfad außerhalb ab: dasselbe, was Claude als verweigerte Berechtigung meldet. */
const outsideCall = v.object({
  type: v.literal('mcpToolCall'),
  server: v.string(),
  result: v.object({ structuredContent: v.object({ reason: v.literal('outside') }) })
})

/** Der Turn ist zu Ende (`turn`) oder die Verbindung (`lost`). */
type WatchedEnd = 'turn' | 'lost'

/** Codex erreichte den Dienst nicht: Verbindungsfehler ohne Antwort eines Servers. */
function offline(error: unknown): boolean {
  const failed = connectionError(error)
  return failed !== undefined && typeof failed.status !== 'number'
}

const failureOf = (error: unknown): TurnFailureReason => (offline(error) ? 'offline' : turnReason(classify(error)))

/**
 * `writes`: Das Profil darf Dateien ändern. Sonst gilt eine Änderung wie ein Werkzeug, das es nicht gibt: abgelehnt, und
 * der Turn antwortet weiter, wie Claude ohne Edit und Write (Codex kann `apply_patch` nicht abschalten).
 */
export function watchTurn(events: Pick<TurnEvents, 'emit' | 'text'>, now: () => number, writes: boolean) {
  let rpc: Pick<Rpc, 'send'> | undefined
  let threadId: string | undefined
  let folderServer: string | undefined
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
    const result = DECLINED[method]
    if (!result && !method.endsWith('/requestApproval')) return false
    if (writes || method !== FILE_CHANGE) deny()
    return !!result && !!rpc?.send({ id, result })
  }
  function deny() {
    if (!denied) events.emit({ kind: 'permission-required' })
    denied = true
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
      const { item } = params
      if (v.is(answer, item)) last = item.text
      else if (v.is(outsideCall, item) && item.server === folderServer) deny()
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
    /** Ab jetzt zählt nur dieser Thread; `folder` ist der Name des Servers der Ordnerwerkzeuge. */
    follow(thread: string, connection: Pick<Rpc, 'send'>, folder: string | undefined) {
      threadId = thread
      folderServer = folder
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
