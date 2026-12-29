import type { GitActionOutcome, GitActionReason } from '../../shared/git/git-actions'
import type { GitCli, GitRun } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import type { VisibleGitEnd } from './visible-git'
import type { Resources } from './action-resources'
import type { GitQuestion } from './git-run'

/** Ein Auftrag behält Ressourcen, Bestätigung und Abbruch über alle Teilschritte. */
export interface PanelRun {
  cli: GitCli
  files: GitFiles
  target: Resources
  current(): boolean
  uncertain(): void
  pendingReview: Map<string, Set<string>>
  validate(): Promise<boolean>
  /**
   * Ist diese Frage bestätigt? Ohne Bestätigung endet der Lauf mit `confirm`, sobald der Schritt zurückkehrt; bis hierher
   * darf er nichts geändert haben, außer was `made` nennt.
   */
  confirm(question: GitQuestion): boolean
  /** Die mitgegebenen Antworten; nötig, wo die Frage etwas nennt, das der Auftrag nicht kennt. */
  answers: readonly GitQuestion[]
  /** Der Commit, den ein früherer Aufruf dieses Auftrags schon machte. */
  made: string | undefined
  /** Ab hier steht dieser Commit; eine spätere Rückfrage nennt ihn. */
  committed(head: string): void
  /** Lief der letzte Prozess in eine Abfrage, die niemand beantwortet, und wurde darum beendet? */
  wantedInput(): boolean
  launch(
    args: string[],
    verify: () => Promise<boolean>,
    /** `hooks`: Hooks des Projekts rechnen darin, vielleicht lange; eine angefangene Zeile ist dann keine Abfrage. */
    options?: { indexFile?: string; publishing?: boolean; hooks?: boolean }
  ): Promise<VisibleGitEnd>
}

export const failure = (reason: GitActionReason, gitMessage?: string): GitActionOutcome =>
  gitMessage ? { ok: false, reason, gitMessage } : { ok: false, reason }

export function output(result: GitRun) {
  return 'reason' in result || result.exitCode !== 0 || result.stdout.includes('\ufffd') ? undefined : result.stdout
}

export function readHead(status: string | undefined) {
  if (!status) return
  const [oid, ref] = ['# branch.oid ', '# branch.head '].map((prefix) =>
    status
      .split('\0')
      .find((r) => r.startsWith(prefix))
      ?.slice(prefix.length)
  )
  return oid && ref ? { head: oid, branch: ref } : undefined
}
