/**
 * Stellt neue Zeilen `**Frage:**` offener Läufe dem Nutzer (agent-inbox/13), bevor die Lesung ihr Ergebnis berechnet:
 * Die Anmeldung muss stehen, sonst endete der Lauf in derselben Lesung mit *Frage offen*. Geht es nicht (keine Inbox,
 * kein Fenster), bleibt es dabei. Welche Zeilen es sind, entscheidet `questionsToAsk`.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { questionsToAsk } from '../../shared/autopilot/question-asks'
import type { AskedQuestion } from '../../shared/autopilot/run-waits'
import type { AskAutopilotQuestion } from '../ports/autopilot-questions'
import type { AutopilotProfile } from '../ports/autopilot-profile'
import type { Look } from './start-selection'

interface Parts {
  runs: Pick<AutopilotProfile['runs'], 'runs'>
  /** Ohne Fenster fehlt sie: Niemand könnte antworten. */
  askQuestion?: AskAutopilotQuestion | undefined
}

/** Der Worktree steht als Text im Verlauf; als Pfad markiert erst nach der Prüfung. */
const pathSchema = v.pipe(v.string(), v.nonEmpty(), v.maxLength(4_096), v.brand('AbsolutePath'))

export async function askQuestions(
  { runs, askQuestion }: Parts,
  root: AbsolutePath,
  reading: Pick<Look, 'workflow' | 'sessions' | 'seenSince'> & {
    tickets: Look['snapshot']['tickets']
    asked: readonly AskedQuestion[]
  }
): Promise<boolean> {
  if (!askQuestion) return false
  const refused = new Set<string>()
  let any = false
  for (const { worktree, ...ask } of questionsToAsk(runs.runs(root), reading)) {
    const cwd = v.safeParse(pathSchema, worktree)
    // Nach einer nicht gestellten Zeile endet der Lauf; die weiteren stellt er nicht mehr.
    if (!cwd.success || refused.has(ask.sessionId)) continue
    if ((await askQuestion(root, { ...ask, cwd: cwd.output })) === 'asked') any = true
    else refused.add(ask.sessionId)
  }
  return any
}
