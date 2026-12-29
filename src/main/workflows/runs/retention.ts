/**
 * Wie viele beendete Läufe das Journal je Umgebung behält (checks/07): Jeder Prüfpunkt liest und schreibt es ganz, und
 * so lange steht die App. Offene Läufe bleiben immer. Läufe, die einander aufriefen, neu starteten oder abzweigten, gehen
 * nur zusammen. Zwei Arten bleiben, weil nur das Journal etwas belegt: Läufe, die eine Entscheidung genutzt haben, sonst
 * gälte sie ein zweites Mal (E322), und wiederholte Prüfungen eines Tickets, sonst fehlte ihr Ergebnis. Rein.
 */
import { readDecisionQuestion } from '../../../shared/workflows/decision-question'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import { ongoing } from './ongoing'

/** So viele beendete Läufe bleiben mindestens. */
export const KEPT_RUNS = 200

interface Entry {
  environment: string
  run: WorkflowRun
}

const proves = ({ review, checkpoints }: WorkflowRun) =>
  !!review ||
  checkpoints.some(
    ({ kind, usedAnswer, questionId }) => !!usedAnswer || (kind === 'answer' && !!readDecisionQuestion(questionId))
  )

/** Je Lauf der älteste, von dem er stammt; fehlt der im Journal, er selbst. */
function families(runs: readonly WorkflowRun[]): WorkflowRun[][] {
  const byId = new Map(runs.map((run) => [run.runId, run]))
  const found = new Map<string, WorkflowRun[]>()
  for (const run of runs) {
    let first = run
    const seen = new Set([run.runId])
    for (let next = first.source && byId.get(first.source.runId); next && !seen.has(next.runId);) {
      seen.add(next.runId)
      first = next
      next = first.source && byId.get(first.source.runId)
    }
    found.set(first.runId, [...(found.get(first.runId) ?? []), run])
  }
  return [...found.values()]
}

const lastAt = (family: readonly WorkflowRun[]) => Math.max(...family.map((run) => run.checkpoints.at(-1)?.at ?? 0))

/** Die Einträge ohne die ältesten beendeten Läufe von `environment`; andere Umgebungen bleiben, wie sie sind. */
export function retained<E extends Entry>(entries: E[], environment: string, kept = KEPT_RUNS): E[] {
  const local = entries.flatMap(({ environment: at, run }) => (at === environment ? [run] : []))
  if (local.length <= kept) return entries
  const over = families(local)
    .filter((family) => !family.some((run) => ongoing(run) || proves(run)))
    .toSorted((a, b) => lastAt(b) - lastAt(a))
  const gone = new Set<string>()
  let count = 0
  for (const family of over) {
    if (count >= kept) for (const { runId } of family) gone.add(runId)
    count += family.length
  }
  return gone.size ? entries.filter(({ environment: at, run }) => at !== environment || !gone.has(run.runId)) : entries
}
