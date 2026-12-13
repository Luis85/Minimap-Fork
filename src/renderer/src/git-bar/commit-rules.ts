/**
 * Regeln für Vormerken und Commit in der Git-Leiste (git-integration/05, I10):
 * welche Pfade ein ＋ oder − trifft, wie viele Dateien vorgemerkt sind, wann
 * „Commit“ und „Amend“ gehen und ob der letzte Commit schon gepusht ist. Nur
 * ganze Dateien, nie Teile einer Datei.
 */
import type { CheckoutStatus } from '../../../shared/git/checkout-status'
import type { WorkingChange } from '../../../shared/git/working-changes'
import type { GitFileRow } from './file-rows'

/** Die vorgemerkten Dateien; Konflikte zählen nicht, sie merkt erst „gelöst“ vor (I23). */
export function stagedCount(changes: readonly WorkingChange[]): number {
  return changes.filter(({ change, staging }) => change !== 'conflict' && staging !== 'unstaged').length
}

/** Die Pfade für `git add`: je Zeile ihre Datei. */
export function stagePaths(rows: readonly Pick<GitFileRow, 'path'>[]): string[] {
  return [...new Set(rows.map(({ path }) => path))]
}

/**
 * Die Pfade für `git restore --staged`: je Zeile ihre Datei, bei einer
 * Umbenennung auch der alte Name, sonst bliebe dessen Löschen vorgemerkt.
 */
export function unstagePaths(rows: readonly Pick<GitFileRow, 'path' | 'target'>[]): string[] {
  return [...new Set(rows.flatMap(({ path, target }) => (target.from ? [path, target.from] : [path])))]
}

/** Was das Commit-Feld über den Stand weiß. */
export interface CommitFacts {
  message: string
  staged: number
  /** Es gibt einen Commit (`HEAD`). */
  hasHead: boolean
  /** Eine Aktion läuft gerade. */
  busy: boolean
}

/** „Commit“ und „Commit & Push“: nur mit Nachricht und vorgemerkten Dateien. */
export function canCommit({ message, staged, busy }: CommitFacts): boolean {
  return !busy && staged > 0 && message.trim() !== ''
}

/** „Amend“: Es gibt einen letzten Commit und etwas zu ändern, eine Nachricht oder vorgemerkte Dateien. */
export function canAmend({ message, staged, hasHead, busy }: CommitFacts): boolean {
  return !busy && hasHead && (staged > 0 || message.trim() !== '')
}

/**
 * Ist der letzte Commit schon gepusht? Ja, wenn der Branch einen Upstream hat
 * und nicht voraus ist: Dann steht `HEAD` schon auf dem Remote. Ohne lesbaren
 * Stand des Checkouts nein (dann fragt Git beim Push, I22).
 */
export function lastCommitPushed(checkout: Pick<CheckoutStatus, 'ahead'> | null): boolean {
  return checkout !== null && checkout.ahead === 0
}

/** Die Nachricht für Git: ohne Leerraum am Rand; beim Amend ohne Text keine (die alte bleibt). */
export function cleanMessage(message: string): string | undefined {
  const trimmed = message.trim()
  return trimmed === '' ? undefined : trimmed
}
