import type { AbsolutePath } from '../../shared/brands'
import type { UnsentDecision } from '../../shared/autopilot/runs'
import { finishedDecision, type AutopilotDecisionRuns } from '../ports/autopilot-decisions'

/**
 * Die Sessions mit offener Entscheidungsanmeldung der Umgebung (Q94): Ihr Lauf ist nicht beendet, die Session
 * wartet oder ist angehalten, bis der Nutzer antwortet. Für Warteschlange und Wächter des Autopiloten.
 */
export async function decidingSessions(
  runs: Pick<AutopilotDecisionRuns, 'list'>,
  root: AbsolutePath
): Promise<readonly string[]> {
  return (await runs.list(root)).filter((run) => !finishedDecision(run)).map((run) => run.sessionId)
}

/** Freigegebene Entscheidungen, die sicher nicht hinausgingen (cli-aufrufe/53): je Session zählt nur ihr letzter Lauf. */
export async function unsentDecisions(
  runs: Pick<AutopilotDecisionRuns, 'list'>,
  root: AbsolutePath
): Promise<readonly UnsentDecision[]> {
  const latest = new Map((await runs.list(root)).map((run) => [run.sessionId, run]))
  return [...latest.values()].flatMap(({ sessionId, phase, failure }) =>
    phase === 'uncertain' && failure ? [{ sessionId, failure }] : []
  )
}
