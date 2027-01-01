/**
 * Ein Dokument annehmen oder ablehnen (checks/24) ist ein Tipp, aber derselbe Weg wie bei einer Sichtprüfung: freigeben,
 * starten, urteilen. Freigegeben wird dabei nur ein Schritt für einen Menschen; ausgeführt wird nichts.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { WorkflowRuns } from '../../ports/workflow-runs'

interface Decision {
  workflow: { id: string; version: string; file: string }
  worktree?: AbsolutePath
  passed: boolean
  evidence: string
}
interface Steps {
  /** Hält fest, welchem Commit das Urteil gilt, bevor der Lauf endet. */
  began(run: string): Promise<void>
  /** Ob das Ergebnis dieses Laufs schon zählt. */
  counted(run: string): Promise<boolean>
}

const EVERY_MS = 50
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, EVERY_MS))

export async function decideDocument(
  runs: WorkflowRuns,
  { workflow, worktree, passed, evidence }: Decision,
  { began, counted }: Steps,
  withinMs = 5000
): Promise<{ ok: true } | { reason: string }> {
  const shown = await runs.requests.look(workflow)
  if ('seen' in shown) {
    const approved = await runs.requests.approve(workflow, shown.seen)
    if ('reason' in approved && approved.reason !== 'granted') return approved
  } else if (shown.reason !== 'granted') return shown
  const started = await runs.start({ plan: workflow, values: {}, ...(worktree && { worktree }) })
  if ('reason' in started) return started
  const { runId } = started
  await began(runId)
  const until = Date.now() + withinMs
  // Der Lauf braucht einen Moment, bis er bei seinem Schritt für den Menschen ankommt.
  for (;;) {
    const judged = await runs.judge({ runId, passed, evidence })
    if (!('reason' in judged)) break
    if (judged.reason !== 'stale' || Date.now() > until) return judged
    await pause()
  }
  // Erst dann zeigt der Pull Request das Urteil; sonst stünde nach dem Tipp noch der alte Stand da.
  while (!(await counted(runId)) && Date.now() < until) await pause()
  return { ok: true }
}
