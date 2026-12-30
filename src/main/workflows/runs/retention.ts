/**
 * Welche beendeten Läufe das Journal je Umgebung behält (checks/07): Jeder Prüfpunkt liest und schreibt es ganz, und so
 * lange steht die App. Alle anderen wandern in die Tagesdateien (`ports/run-archive.ts`). Offene Läufe bleiben immer.
 * Läufe, die einander aufriefen, neu starteten oder abzweigten, gehen nur zusammen. Die jüngsten bleiben noch, weil das
 * Tageslimit der Auslöser, der Schleifenschutz und das Schließen der Sessions sie dort suchen. Zwei Arten bleiben, weil nur das Journal etwas belegt: Läufe, die eine Entscheidung genutzt haben, sonst
 * gälte sie ein zweites Mal (E322), und wiederholte Prüfungen eines Tickets, sonst fehlte ihr Ergebnis. Rein.
 */
import { readDecisionQuestion } from '../../../shared/workflows/decision-question'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { EndedFamily } from '../../ports/run-archive'
import { ongoing } from './ongoing'

/** So viele beendete Läufe bleiben immer, und so viele höchstens, wenn sie im letzten Tag endeten. */
const KEPT = { always: 50, lastDay: 200 }
const DAY_MS = 24 * 60 * 60 * 1000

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

/** Was im Journal bleibt, und die Familien von `environment`, die es verlassen; andere Umgebungen bleiben ganz. */
export function settled<E extends Entry>(
  entries: E[],
  environment: string,
  now: number,
  kept = KEPT
): { stay: E[]; leave: EndedFamily[] } {
  const local = entries.flatMap(({ environment: at, run }) => (at === environment ? [run] : []))
  if (local.length <= kept.always) return { stay: entries, leave: [] }
  const over = families(local)
    .filter((family) => !family.some((run) => ongoing(run) || proves(run)))
    .map((runs) => ({ runs, at: lastAt(runs) }))
    .toSorted((a, b) => b.at - a.at)
  let count = 0
  const leave = over.filter(({ runs, at }) => {
    const stays = count < (at > now - DAY_MS ? kept.lastDay : kept.always)
    count += runs.length
    return !stays
  })
  const gone = new Set(leave.flatMap(({ runs }) => runs.map(({ runId }) => runId)))
  return {
    stay: gone.size
      ? entries.filter(({ environment: at, run }) => at !== environment || !gone.has(run.runId))
      : entries,
    leave
  }
}
