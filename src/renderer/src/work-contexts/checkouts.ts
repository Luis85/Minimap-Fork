/**
 * Arbeitsstände und Arbeitskopien in beiden Leserichtungen (M15, Ticket 75; ADR 0032). Beide
 * Richtungen lesen denselben Index des Bestands: Der Editor eines Stands zeigt seine Arbeitskopien,
 * die Ansicht eines Worktrees ihre Stände. Eine Zuordnung, deren Pfad heute ein anderer Ordner
 * belegt (`replaced`), zählt nur noch beim Stand als veralteter Verweis, nie bei der neuen Kopie.
 *
 * Drei getrennte Orte (D51): die Vorschau (die Arbeitskopie, die der Hauptbereich zeigt), die
 * aktuelle Arbeitskopie des Fensters (nur durch „Als Arbeitskopie wählen“ gewechselt) und das
 * Schreibziel einer Session (ihr Arbeitsordner, fest ab dem Start). Hier stehen nur Vergleiche und
 * Namen; den Zustand hält `stores/checkout-selection.ts`.
 */
import { worktreeName, type WorktreeView } from '../../../shared/git/worktrees'
import { sameFolder, type PathPlatform } from '../../../shared/path-containment'
import type { Assignment } from '../../../shared/work-contexts/assignments'

/** Die Stände, die der Arbeitskopie unter `path` zugeordnet sind; ersetzte Verweise nicht. */
export function assignedAt(rows: readonly Assignment[], path: string, platform: PathPlatform): Assignment[] {
  return rows.filter((row) => row.status !== 'replaced' && sameFolder(row.path, path, platform))
}

/** Die Arbeitskopien eines Stands, auch fehlende und ersetzte: als veraltete Verweise. */
export function assignedTo(rows: readonly Assignment[], contextId: string): Assignment[] {
  return rows.filter((row) => row.contextId === contextId)
}

/** Was es braucht, um eine Arbeitskopie zu benennen. */
export interface CheckoutNaming {
  /** Der Hauptordner, der Ordner der Umgebung. */
  environment: string
  /** Sein Branch, wenn bekannt. */
  mainBranch: string | null | undefined
  worktrees: readonly Pick<WorktreeView, 'path' | 'branch'>[]
  /** Das Wort für den Hauptordner ohne bekannten Branch. */
  mainWord: string
  platform: PathPlatform
}

/** Der Name einer Arbeitskopie wie im Clickdummy: ihr Branch, sonst ihr Ordnername. */
export function checkoutName(path: string, naming: CheckoutNaming): string {
  if (sameFolder(path, naming.environment, naming.platform)) return naming.mainBranch || naming.mainWord
  const tree = naming.worktrees.find((one) => sameFolder(one.path, path, naming.platform))
  return tree?.branch ?? worktreeName(path)
}

/** Der Ordner einer Ansicht: `null` meint den Hauptordner. */
export const checkoutPath = (path: string | null, environment: string): string => path ?? environment

/**
 * Was am Eingabefeld steht: das Schreibziel der Session und, nur wenn sie abweicht, die aktuelle
 * Arbeitskopie. Weder Start noch Versand ändern eine von beiden.
 */
export function sessionFolder(
  target: string,
  current: string | undefined,
  platform: PathPlatform
): { target: string; current?: string } {
  return current === undefined || sameFolder(target, current, platform) ? { target } : { target, current }
}
