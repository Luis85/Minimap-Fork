import type { AbsolutePath, SessionId, EntryPath } from '../../shared/brands'
import { keptOutput, type UnattendedStartOutcome } from '../../shared/autopilot/unattended-start'
import type { Failure } from '../../shared/failure'
import { gitFolder } from '../../shared/git/worktrees'
import type { WorkflowConfig } from '../../shared/workflow/model'
import { writeTicket, type BoardWrite } from '../workflow'

type StartPlan = { config: WorkflowConfig; entry: EntryPath; stage: string | undefined }
type StartFailure = Extract<UnattendedStartOutcome, { reason: string }>
type LinkDependencies = { files: BoardWrite['files']; board: BoardWrite['state']; language(): BoardWrite['language'] }

export async function linkStarted(
  deps: LinkDependencies,
  environmentPath: AbsolutePath,
  plan: StartPlan,
  sessionId: SessionId,
  worktree: string
): Promise<UnattendedStartOutcome> {
  const session = { sessionId, worktree }
  return (await linked(deps, environmentPath, plan, session))
    ? session
    : { reason: 'link-failed', ...session, launched: true }
}

/**
 * Schreibt `stage` und `sessions:` in die Kopie des Tickets im Worktree, nie
 * in den Hauptordner (Q11, Q12); ohne `hash`: auf dem Stand, den es dort liest.
 * `false`, wenn das nicht gelang, auch nach einem Wurf: Die Session läuft dann,
 * aber das Ticket steht weiter in der Auslöserspalte (Q76).
 */
async function linked(
  deps: LinkDependencies,
  environmentPath: AbsolutePath,
  plan: StartPlan,
  { sessionId, worktree }: { sessionId: SessionId; worktree: string }
): Promise<boolean> {
  const write: BoardWrite = {
    state: deps.board,
    files: deps.files,
    environmentPath,
    config: plan.config,
    language: deps.language()
  }
  try {
    const result = await writeTicket(
      write,
      plan.entry,
      undefined,
      { kind: 'linkSession', sessionId, stage: plan.stage },
      gitFolder(worktree)
    )
    return result.kind === 'saved'
  } catch {
    return false
  }
}

/** Ein gescheiterter Start mit der Ausgabe von Claude und dem, was bis dahin geschah. */
export function startFailed(
  { kind, message }: Failure,
  worktree: string,
  progress: { launched: boolean; verified: boolean; verifyCopy?: boolean | undefined }
): StartFailure {
  const output = keptOutput(toolOutput(message))
  return {
    reason: 'start-failed',
    worktree,
    ...(output && { output }),
    failure: kind,
    ...(progress.verified && progress.verifyCopy && { copyVerified: true as const }),
    ...(progress.launched && { launched: true as const })
  }
}

/**
 * Die Ausgabe von Claude in der Meldung eines gescheiterten Starts: Die erste
 * Zeile ist immer ein Satz der App (`Failed`), danach folgt, was Claude schrieb.
 * Den Satz nennt schon das Wort der Ursache (Q78); ohne Ausgabe bleibt nichts.
 */
function toolOutput(message: string): string {
  const lineBreak = message.indexOf('\n')
  return lineBreak < 0 ? '' : message.slice(lineBreak + 1).trim()
}
