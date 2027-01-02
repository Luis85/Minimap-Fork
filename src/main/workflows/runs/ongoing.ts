/** Ob ein Lauf noch etwas vor sich hat; dieselbe Regel für Auslöser, Fastlane und das Aufbewahren. Rein. */
import type { WorkflowRun } from '../../../shared/workflows/journal'

const ENDED: readonly string[] = ['completed', 'stopped', 'cancelled']
const OPEN: readonly string[] = ['running', 'waiting', 'unknown']

/**
 * Auch ein Lauf, der jemanden braucht, ist nicht zu Ende: Seine Session und ihr Worktree sind nicht fertig. Scheitert
 * ein Zweig oder lehnt jemand ihn ab, während ein anderer noch offen ist, geht er ebenso weiter.
 */
export function ongoing(run: WorkflowRun): boolean {
  const state = run.checkpoints.at(-1)?.state
  if (!state || ENDED.includes(state.status)) return false
  if (state.status !== 'failed' && state.status !== 'rejected') return true
  return state.pending.some(({ status }) => OPEN.includes(status))
}
