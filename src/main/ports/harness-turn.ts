import * as v from 'valibot'
import { turnEventSchema } from '../../shared/agent-provider'
import { untilAborted } from '../../shared/util/until-aborted'
import { targets } from '../../shared/provider-settings'
import type { AbsolutePath } from '../../shared/brands'
import type { TurnInput, TurnEvent } from '../../shared/agent-provider'
import type { SessionEndReason } from '../../shared/sessions/session-record'
import { turnWindow, type Interventions, type PrepareTurn, type Prepared } from './turn-preparation'
import type { AgentTurns } from './agent-provider'

export type TurnSource = 'inbox' | 'assistant' | 'autopilot' | 'thought'
type TurnLimit = 'steps' | 'time' | 'cost'
type TurnUsage = Omit<Extract<TurnEvent, { kind: 'usage' }>, 'kind'>
export type BeginTurn = (
  source: TurnSource,
  provider: string,
  cwd: AbsolutePath,
  environment?: AbsolutePath
) => (reason: SessionEndReason, usage?: TurnUsage, reached?: TurnLimit, interventions?: Interventions) => void

/** Nur Ollama meldet für die gesonderte Entscheidung einen weiteren Verbrauch. Bei Gemini ersetzt der Endstand den Zwischenstand. */
function turnUsage(provider: string, end: ReturnType<BeginTurn>) {
  let total: TurnUsage | undefined
  let invalid = false
  let reached: TurnLimit | undefined
  return {
    timedOut: () => {
      reached = 'time'
    },
    record(event: TurnEvent) {
      if (event.kind === 'failure' && v.is(turnEventSchema, event)) reached ??= limitOf(event)
      if (event.kind !== 'usage' || invalid) return
      const parsed = v.safeParse(turnEventSchema, event)
      if (!parsed.success || parsed.output.kind !== 'usage') {
        invalid = true
        return
      }
      const { kind: _kind, ...measurement } = parsed.output
      if (provider !== targets.ollama.instanceId) {
        total = measurement
        return
      }
      if (measurement.inputTokens === undefined || measurement.outputTokens === undefined) {
        invalid = true
        return
      }
      const inputTokens = measurement.inputTokens + (total?.inputTokens ?? 0)
      const outputTokens = measurement.outputTokens + (total?.outputTokens ?? 0)
      invalid = !Number.isSafeInteger(inputTokens) || !Number.isSafeInteger(outputTokens)
      total = { inputTokens, outputTokens }
    },
    finish(reason: SessionEndReason, interventions?: Interventions) {
      if (interventions?.length) end(reason, invalid ? undefined : total, reached, interventions)
      else if (reached) end(reason, invalid ? undefined : total, reached)
      else if (total && !invalid) end(reason, total)
      else end(reason)
    }
  }
}

function limitOf(event: Extract<TurnEvent, { kind: 'failure' }>): TurnLimit | undefined {
  if (event.reason === 'timeout' || event.reason === 'time-limit') return 'time'
  if (event.reason === 'step-limit') return 'steps'
  if (event.reason === 'cost-limit') return 'cost'
  return event.reached
}

function wrongBinding(source: TurnSource, session: TurnInput['session'], id: string, bound: boolean) {
  if ((session.kind === 'resume' || source === 'assistant') && session.id !== id) return true
  return bound && (source === 'assistant' || source === 'autopilot')
}

function resultOf(
  event: TurnEvent,
  session: TurnInput['session'],
  source: TurnSource,
  bound: boolean
): SessionEndReason {
  if (!v.is(turnEventSchema, event)) return 'failed'
  if (event.kind === 'failure' || event.kind === 'permission-required') return 'failed'
  if (event.kind === 'session-bound' && wrongBinding(source, session, event.sessionId, bound)) return 'failed'
  if (event.kind !== 'result') return 'connection-lost'
  if (source === 'assistant' && (!bound || event.decision.kind !== 'reply')) return 'failed'
  if (source === 'autopilot' && !bound) return 'failed'
  if (source === 'thought' && !['reply', 'request_human'].includes(event.decision.kind)) return 'failed'
  return 'exited'
}

/** Konto und Freigabe reichen den Aufruf durch. Nur die letzte Bindung vor dem Adapter eröffnet den Lauf. */
export function harnessTurn(
  turns: AgentTurns,
  input: TurnInput,
  signal: AbortSignal,
  binding?: {
    begin: BeginTurn
    provider: string
    source: TurnSource
    environment?: AbsolutePath | undefined
    prepare?: PrepareTurn | undefined
  }
): AsyncIterable<TurnEvent> {
  if (!binding) return turns.startTurn(input, signal)
  return tracked(binding)

  async function* tracked({ begin, source, provider, environment, prepare }: NonNullable<typeof binding>) {
    const plan = prepare?.(environment ?? input.cwd, input.cwd, input.prompt, provider)
    if (plan && 'reason' in plan) {
      yield { kind: 'failure', reason: plan.reason } as const
      return
    }
    const usage = turnUsage(provider, begin(source, provider, input.cwd, environment))
    let bound = false
    let reason: SessionEndReason = 'connection-lost'
    try {
      for await (const event of guardedTurn(turns, input, signal, plan, usage.timedOut)) {
        if (reason !== 'failed') {
          reason = signal.aborted ? 'stopped' : resultOf(event, input.session, source, bound)
        }
        usage.record(event)
        if (event.kind === 'session-bound') bound = true
        yield event
      }
    } catch (error) {
      reason = 'failed'
      throw error
    } finally {
      usage.finish(signal.aborted && reason === 'connection-lost' ? 'stopped' : reason, plan?.interventions)
    }
  }
}

function reported(event: TurnEvent, plan: Prepared): TurnEvent {
  if (event.kind === 'failure' && event.reached === 'steps' && plan.harness?.steps !== undefined)
    return { ...event, reason: 'step-limit' }
  return event
}

/** Alle Adapter geben vor der Ausführung erst started zurück. Wartet schon die Vorbereitung, darf das
 * nächste Ereignis nicht mehr angefordert werden. Nach started muss der Adapter das Ende bestätigen. */
async function* preparedStream(stream: AsyncIterable<TurnEvent>, signal: AbortSignal): AsyncIterable<TurnEvent> {
  const iterator = stream[Symbol.asyncIterator]()
  const next = iterator.next().then(
    (step) => ({ step }),
    (error: unknown) => ({ error })
  )
  const first = await untilAborted<Awaited<typeof next> | undefined>(next, signal, undefined)
  if (!first) {
    void iterator.return?.().catch(() => {})
    yield { kind: 'failure', reason: 'canceled' }
    return
  }
  if ('error' in first) throw first.error
  let current = first.step
  try {
    while (!current.done) {
      yield current.value
      current = await iterator.next()
    }
  } finally {
    if (!current.done) await iterator.return?.()
  }
}

function lateEvent(event: TurnEvent): TurnEvent | undefined {
  if (event.kind === 'usage' || event.kind === 'session-bound') return event
  if (event.kind === 'failure' && event.reason === 'unclear') return event
  if (event.kind === 'failure' || event.kind === 'result') {
    return {
      kind: 'failure',
      reason: 'time-limit',
      ...(event.limit && { limit: event.limit }),
      ...(event.sessionEnded && { sessionEnded: true })
    }
  }
}

function inWindow(event: TurnEvent, window: ReturnType<typeof turnWindow>, shorter: boolean): boolean {
  if (event.kind === 'failure' || event.kind === 'result') window.dispose()
  const timeout = shorter && event.kind === 'failure' && event.reason === 'timeout'
  return !timeout && !window.expired()
}

async function* guardedTurn(
  turns: AgentTurns,
  input: TurnInput,
  signal: AbortSignal,
  plan: Prepared | undefined,
  timedOut: () => void
): AsyncIterable<TurnEvent> {
  if (!plan) return yield* turns.startTurn(input, signal)
  const window = turnWindow(signal, plan.timeMs, input.deadline)
  try {
    const request = { ...input, prompt: plan.prompt, deadline: window.deadline }
    const stream = turns.startTurn(request, window.signal, plan.harness)
    const shorter = window.deadline < input.deadline
    const events = shorter ? preparedStream(stream, window.signal) : stream
    for await (const event of events) {
      if (inWindow(event, window, shorter)) {
        yield reported(event, plan)
        continue
      }
      timedOut()
      const late = lateEvent(event)
      if (late) yield late
      if (late?.kind === 'failure') return
    }
  } catch (error) {
    if (!window.expired()) throw error
  } finally {
    window.dispose()
  }
  if (window.expired()) {
    timedOut()
    yield { kind: 'failure', reason: 'unclear' }
  }
}
