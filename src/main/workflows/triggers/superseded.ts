/**
 * Läufe, die ein neuer Commit überholt (checks/05): Prüft ein Workflow genau den Commit eines Pull Requests, ist sein Lauf
 * zu einem älteren desselben Pull Requests umsonst, auch einer, der auf einen Menschen wartet. Was erst wartet, ersetzt
 * schon `queued` (`deferred.ts`).
 */
import type { WorkflowRun } from '../../../shared/workflows/journal'
import { ongoing } from '../runs/ongoing'
import type { Deferred } from './deferred'

/** Nur Läufe, die ein Auslöser begann: Was ein Mensch startete oder ein anderer Lauf aufrief, bleibt. */
export function superseded(id: string, fresh: readonly Deferred[], all: readonly WorkflowRun[]): string[] {
  const heads = new Map(fresh.flatMap(({ pull }) => (pull?.commit ? [[pull.number, pull.commit] as const] : [])))
  return all
    .filter(({ definition, occurrence, pull }) => definition.id === id && !!occurrence && !!pull?.commit)
    .filter((run) => {
      const head = run.pull && heads.get(run.pull.number)
      return !!head && head !== run.pull?.commit && ongoing(run)
    })
    .map(({ runId }) => runId)
}
