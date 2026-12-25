/**
 * Der eine Leser für den Ereignisstrom eines Turns (`AgentTurns.startTurn`): von den Ereignissen des Anbieters zu dem
 * Ende, das sie ihm geben. Die Zustellung der Inbox (`src/main/agent-inbox/turn-outcome.ts`) und die Gedanken der
 * Minimap-Agenten (`src/main/agents/thought.ts`) nutzen ihn; jeder macht aus dem Ende seinen eigenen Ausgang. Er steht
 * neben dem Port, weil die zwei Funktionen einander nicht kennen. Er liest nur, was der Port liefert, und startet nichts neu.
 */
import * as v from 'valibot'
import {
  turnEventSchema,
  type TurnDecision,
  type TurnEvent,
  type TurnFailureReason,
  type TurnInput
} from '../../shared/agent-provider'
import type { SessionId } from '../../shared/brands'
import type { AgentTurns } from './agent-provider'

/**
 * `end`: Der Anbieter hat den Turn beendet; `sessionEnded`, wenn er die Session danach verwarf (agent-inbox/61). Nur mit
 * `reason` gibt es kein eindeutiges Ende: ein ungültiges Ereignis (`invalid-result`), eine fremde Session, ein Abriss
 * oder ein Wurf (`unclear`).
 */
type TurnReading =
  | { end: { decision: TurnDecision } | { reason: TurnFailureReason }; sessionEnded: true | undefined }
  | { reason: 'invalid-result' | 'unclear' }

interface TurnListener {
  /** Text der Antwort, solange niemand den Turn abgebrochen hat. */
  onText?: ((chunk: string) => void) | undefined
  /** Die Session eines neuen Turns; manche Anbieter vergeben die Kennung selbst. */
  onSessionBound?: ((sessionId: SessionId) => void) | undefined
}

/**
 * Das Ende, wenn dieses Ereignis eins ist. Nach einer verweigerten Freigabe zählt das Ergebnis nicht; meldet eine
 * Fortsetzung eine andere Session als ihre eigene, ist unklar, wo der Turn lief.
 */
function endOf(event: TurnEvent, session: TurnInput['session'], permissionRequired: boolean): TurnReading | undefined {
  if (event.kind === 'session-bound')
    return session.kind === 'resume' && event.sessionId !== session.id ? { reason: 'unclear' } : undefined
  if (event.kind === 'failure') return { end: { reason: event.reason }, sessionEnded: event.sessionEnded }
  if (event.kind !== 'result') return undefined
  const { decision, sessionEnded } = event
  return { end: permissionRequired ? { reason: 'permission-required' } : { decision }, sessionEnded }
}

/** Liest einen Turn bis zu seinem Ende. Wirft nie. */
export async function readTurn(
  turns: AgentTurns,
  input: TurnInput,
  signal: AbortSignal,
  { onText, onSessionBound }: TurnListener
): Promise<TurnReading> {
  const { session } = input
  let permissionRequired = false
  try {
    for await (const candidate of turns.startTurn(input, signal)) {
      const decoded = v.safeParse(turnEventSchema, candidate)
      if (!decoded.success) return { reason: 'invalid-result' }
      const event = decoded.output
      if (event.kind === 'text-delta' && !signal.aborted) onText?.(event.text)
      if (event.kind === 'permission-required') permissionRequired = true
      if (event.kind === 'session-bound' && session.kind === 'new') onSessionBound?.(event.sessionId)
      const ended = endOf(event, session, permissionRequired)
      if (ended) return ended
    }
  } catch {
    // Der Prozess könnte bereits begonnen haben. Denselben Auftrag nicht von selbst wiederholen.
  }
  return { reason: 'unclear' }
}
