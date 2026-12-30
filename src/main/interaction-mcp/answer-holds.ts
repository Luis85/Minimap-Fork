/**
 * Warum gespeicherte Antworten noch nicht bei ihrem Agenten sind (remote-control/432), nur im Speicher: Nach einem
 * Neustart prüft der Kern jede ausstehende Antwort ohnehin neu und nennt den Grund wieder.
 */
import type { AnswerHold } from '../../shared/interactions/answer-hold'

export function createAnswerHolds(changed: () => void) {
  const holds = new Map<string, AnswerHold>()
  return {
    of: (id: string): AnswerHold | undefined => holds.get(id),
    set(id: string, hold: AnswerHold | undefined): void {
      if (holds.get(id) === hold) return
      if (hold) holds.set(id, hold)
      else holds.delete(id)
      changed()
    }
  }
}
export type AnswerHolds = ReturnType<typeof createAnswerHolds>
