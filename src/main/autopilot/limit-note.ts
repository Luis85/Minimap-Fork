import { limitLine } from '../../shared/autopilot/check-red'
import { gitFolder } from '../../shared/git/worktrees'
import { appendComment } from '../../shared/workflow/markdown'
import { relativePath } from '../../shared/workflow/paths'
import type { EnvironmentFiles } from '../ports/environment-files'

/**
 * Schreibt `**An Grenze gestoppt:**` unter „Comments“ in die Kopie des Tickets
 * im Worktree (laufgrenzen/05), nie in den Hauptordner (Q12). `false`, wenn die
 * Kopie fehlt oder sich nicht schreiben lässt.
 */
export async function noteLimit(
  files: Pick<EnvironmentFiles, 'update'>,
  worktree: string,
  ticket: string,
  minutes: number
): Promise<boolean> {
  const entry = relativePath(ticket)
  if (!entry) return false
  const result = await files.update(gitFolder(worktree), entry, (text) => appendComment(text, limitLine(minutes)))
  return !('reason' in result)
}
