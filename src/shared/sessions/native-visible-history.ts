/** Frühere Chatrunden für das Fenster aufbereiten, ohne den Verlauf im Hauptprozess zu kürzen. */
import type { InferOutput } from 'valibot'
import type { conversation } from '../contract/native'
import { MAX_NATIVE_REFERENCES } from './native-context'

type Conversation = InferOutput<typeof conversation>
type Turn = Conversation['history'][number]

function visibleTurn(turn: Turn): Turn {
  const { references } = turn
  if (!references || references.length <= MAX_NATIVE_REFERENCES) return turn
  const earlierAttachments: string[] = []
  for (const ref of references.slice(MAX_NATIVE_REFERENCES)) {
    // Der Leser akzeptiert im Überhang nur frühere Anhänge. Andere Fehler muss der Vertrag erkennen.
    if (ref.kind !== 'attachment') return turn
    earlierAttachments.push(ref.name)
  }
  return { ...turn, references: references.slice(0, MAX_NATIVE_REFERENCES), earlierAttachments }
}

/** Der Auftrag bleibt intern vollständig für die Wiederholung und die nächste Sicherung. */
export function visibleConversation(current: Conversation): Conversation {
  if (!current.history.some((turn) => (turn.references?.length ?? 0) > MAX_NATIVE_REFERENCES)) return current
  return { ...current, history: current.history.map(visibleTurn) }
}
