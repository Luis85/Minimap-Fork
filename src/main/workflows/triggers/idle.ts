/**
 * Welche Läufe nur noch auf einen Menschen warten (workflows/74). Sie arbeiten nicht und zählen darum nicht gegen
 * „Gleichzeitig“: Sonst hielte ein Befund an einem Pull Request alle übrigen auf. Am selben Pull Request bleibt es bei
 * einem schreibenden Lauf (`admission.ts`).
 *
 * Eine Bestätigung fragt Minimap schon, während die Session noch arbeitet; so lange zählt der Lauf weiter.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import { automaticQuestion } from '../../../shared/workflows/triggers'
import { questionSession } from '../settled-sessions'
import type { FactSources } from './facts-wait'
import { awaitingWindow } from './window-wait'

/** So lange nach dem Senden darf eine Session in der Liste noch fehlen, ohne als ruhend zu gelten. */
const LISTED = 2 * 60_000

type Activity = FactSources['sessionActivity']

async function idle(run: WorkflowRun, environment: AbsolutePath, now: number, activity: Activity): Promise<boolean> {
  const last = run.checkpoints.at(-1)
  if (!last) return true
  const { state, at } = last
  // Fehlt nur das Fenster, geht der Lauf von selbst weiter.
  if (state.status === 'running' || awaitingWindow(run).length) return false
  for (const { status, questionId = '' } of state.pending) {
    if (status === 'running') return false
    if (status !== 'waiting') continue
    if (automaticQuestion(questionId) && state.status !== 'paused') return false
    const session = questionSession(questionId)
    if (!session) continue
    const doing = await activity?.(environment, session).catch(() => undefined)
    if (doing === 'working' || (!doing && now - at < LISTED)) return false
  }
  return true
}

/** Die Läufe des Workflows `id`, die auf einen Menschen warten, mit ihrer Kennung. */
export async function idleRuns(
  runs: readonly WorkflowRun[],
  id: string,
  environment: AbsolutePath,
  now: number,
  activity: Activity
): Promise<ReadonlySet<string>> {
  const found = new Set<string>()
  for (const run of runs)
    if (run.occurrence && run.definition.id === id && (await idle(run, environment, now, activity)))
      found.add(run.runId)
  return found
}
