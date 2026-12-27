import * as v from 'valibot'
import { turnEventSchema } from '../../shared/agent-provider'
import { targets } from '../../shared/provider-settings'
import type { AbsolutePath } from '../../shared/brands'
import type { TurnInput, TurnEvent } from '../../shared/agent-provider'
import type { SessionEndReason } from '../../shared/sessions/session-record'
import { turnWindow, type Interventions, type PrepareTurn, type Prepared } from './turn-preparation'
import type { AgentTurns } from './agent-provider'

export type TurnSource = 'inbox' | 'assistant' | 'autopilot' | 'thought'
type TurnLimit = 'steps' | 'time' | 'cost'
type TurnUsage = { inputTokens: number; outputTokens: number }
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
    record(event: TurnEvent) {
      if (event.kind === 'failure' && v.is(turnEventSchema, event)) reached = limitOf(event)
      if (event.kind !== 'usage' || invalid) return
      if (!v.is(turnEventSchema, event)) {
        invalid = true
        return
      }
      const previous = provider === targets.ollama.instanceId ? total : undefined
      const inputTokens = event.inputTokens + (previous?.inputTokens ?? 0)
      const outputTokens = event.outputTokens + (previous?.outputTokens ?? 0)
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
      for await (const event of guardedTurn(turns, input, signal, plan)) {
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

async function* guardedTurn(
  turns: AgentTurns,
  input: TurnInput,
  signal: AbortSignal,
  plan: Prepared | undefined
): AsyncIterable<TurnEvent> {
  if (!plan) return yield* turns.startTurn(input, signal)
  const window = turnWindow(signal, plan.timeMs, input.deadline)
  try {
    const request = { ...input, prompt: plan.prompt, deadline: window.deadline }
    for await (const event of turns.startTurn(request, window.signal, plan.harness)) {
      const timeout = event.kind === 'failure' && event.reason === 'timeout' && window.deadline < input.deadline
      if (window.expired() || timeout) {
        yield { kind: 'failure', reason: 'time-limit' }
        return
      }
      if (event.kind === 'failure' || event.kind === 'result') window.dispose()
      yield reported(event, plan)
    }
  } catch (error) {
    if (!window.expired()) throw error
  } finally {
    window.dispose()
  }
  if (window.expired()) yield { kind: 'failure', reason: 'time-limit' }
}
