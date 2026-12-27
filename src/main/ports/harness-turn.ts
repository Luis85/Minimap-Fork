import * as v from 'valibot'
import { turnEventSchema } from '../../shared/agent-provider'
import type { AbsolutePath } from '../../shared/brands'
import type { TurnInput, TurnEvent } from '../../shared/agent-provider'
import type { SessionEndReason } from '../../shared/sessions/session-record'
import type { AgentTurns } from './agent-provider'

export type TurnSource = 'inbox' | 'assistant' | 'autopilot' | 'thought'
export type BeginTurn = (source: TurnSource, provider: string, cwd: AbsolutePath) => (reason: SessionEndReason) => void

function resultOf(event: TurnEvent, session: TurnInput['session'], previous: SessionEndReason): SessionEndReason {
  if (previous === 'failed' || !v.is(turnEventSchema, event)) return 'failed'
  if (event.kind === 'failure' || event.kind === 'permission-required') return 'failed'
  if (event.kind === 'session-bound' && session.kind === 'resume' && session.id !== event.sessionId) return 'failed'
  return event.kind === 'result' ? 'exited' : previous
}

/** Konto und Freigabe reichen den Aufruf durch. Nur die letzte Bindung vor dem Adapter eröffnet den Lauf. */
export function harnessTurn(
  turns: AgentTurns,
  input: TurnInput,
  signal: AbortSignal,
  binding?: { begin: BeginTurn; provider: string; source: TurnSource }
): AsyncIterable<TurnEvent> {
  if (!binding) return turns.startTurn(input, signal)
  return tracked(binding)

  async function* tracked({ begin, source, provider }: NonNullable<typeof binding>) {
    const finish = begin(source, provider, input.cwd)
    let reason: SessionEndReason = 'connection-lost'
    try {
      for await (const event of turns.startTurn(input, signal)) {
        reason = signal.aborted ? 'stopped' : resultOf(event, input.session, reason)
        yield event
      }
    } catch (error) {
      reason = 'failed'
      throw error
    } finally {
      finish(signal.aborted && reason !== 'exited' ? 'stopped' : reason)
    }
  }
}
