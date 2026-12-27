/**
 * Auf welche neuen Antworten Workflow-Läufe gerade warten (workflow-board/94): Die Läufe melden es über den Port
 * `WorkflowDecisions`, der App-Rahmen bietet danach „Noch einmal freigeben“ an. Nur im Speicher; nach einem Neustart meldet
 * der nächste Takt der Läufe es wieder.
 */
import { sameJson } from '../../shared/interactions/canonical-json'
import type { AwaitedAnswer } from '../../shared/interactions/release-again'
import { createStateSource } from '../page/state-source'

export function createAwaitedAnswers() {
  const reported = new Map<string, readonly AwaitedAnswer[]>()
  const changes = createStateSource<[environmentId: string]>()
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
