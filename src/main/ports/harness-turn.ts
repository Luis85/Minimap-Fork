import * as v from 'valibot'
import { turnEventSchema } from '../../shared/agent-provider'
import { targets } from '../../shared/provider-settings'
import type { AbsolutePath } from '../../shared/brands'
import type { TurnInput, TurnEvent } from '../../shared/agent-provider'
import type { SessionEndReason } from '../../shared/sessions/session-record'
import type { AgentTurns } from './agent-provider'

export type TurnSource = 'inbox' | 'assistant' | 'autopilot' | 'thought'
type TurnLimit = 'steps' | 'time'
type TurnUsage = Omit<Extract<TurnEvent, { kind: 'usage' }>, 'kind'>
export type BeginTurn = (
  source: TurnSource,
  provider: string,
  cwd: AbsolutePath,
  environment?: AbsolutePath
) => (reason: SessionEndReason, usage?: TurnUsage, reached?: TurnLimit) => void

/** Nur Ollama meldet für die gesonderte Entscheidung einen weiteren Verbrauch. Bei Gemini ersetzt der Endstand den Zwischenstand. */
function turnUsage(provider: string, end: ReturnType<BeginTurn>) {
  let total: TurnUsage | undefined
  let invalid = false
  let reached: TurnLimit | undefined
  return {
    record(event: TurnEvent) {
      if (event.kind === 'failure' && v.is(turnEventSchema, event))
        reached = event.reason === 'timeout' ? 'time' : event.reached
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
    finish(reason: SessionEndReason) {
      if (reached) end(reason, invalid ? undefined : total, reached)
      else if (total && !invalid) end(reason, total)
      else end(reason)
    }
  }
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
  binding?: { begin: BeginTurn; provider: string; source: TurnSource; environment?: AbsolutePath | undefined }
): AsyncIterable<TurnEvent> {
  if (!binding) return turns.startTurn(input, signal)
  return tracked(binding)

  async function* tracked({ begin, source, provider, environment }: NonNullable<typeof binding>) {
    const usage = turnUsage(provider, begin(source, provider, input.cwd, environment))
    let bound = false
    let reason: SessionEndReason = 'connection-lost'
    try {
      for await (const event of turns.startTurn(input, signal)) {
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
      usage.finish(signal.aborted && reason === 'connection-lost' ? 'stopped' : reason)
    }
  }
}
