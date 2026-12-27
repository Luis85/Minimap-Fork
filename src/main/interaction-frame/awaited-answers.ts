/**
 * Auf welche neuen Antworten Workflow-Läufe gerade warten (workflow-board/94): Die Läufe melden es über den Port
 * `WorkflowDecisions`, der App-Rahmen bietet danach „Noch einmal freigeben“ an. Nur im Speicher; nach einem Neustart meldet
 * der nächste Takt der Läufe es wieder.
 */
import { sameJson } from '../../shared/interactions/canonical-json'
import type { AwaitedAnswer } from '../../shared/interactions/release-again'
import type { Disposable } from '../ports/disposable'

/** Die Zustandsquelle (`page/state-source.ts`) gibt der Zusammenbau herein: Der Rahmen kennt die Fensterschicht nicht. */
interface Changes {
  on(listener: (environmentId: string) => void): Disposable
  emit(environmentId: string): void
}

export function createAwaitedAnswers(changes: Changes) {
  const reported = new Map<string, readonly AwaitedAnswer[]>()
  const of = (environmentId: string): readonly AwaitedAnswer[] => reported.get(environmentId) ?? []
  return {
    of,
    /** Der ganze Stand einer Umgebung; er ersetzt den vorigen. Derselbe noch einmal meldet nichts. */
    report(environmentId: string, answers: readonly AwaitedAnswer[]): void {
      const next = answers.map(({ interactionId, eventId }) => ({ interactionId, eventId }))
      if (sameJson(of(environmentId), next)) return
      reported.set(environmentId, next)
      changes.emit(environmentId)
    },
    onChange: changes.on
  }
}

export type AwaitedAnswers = ReturnType<typeof createAwaitedAnswers>
