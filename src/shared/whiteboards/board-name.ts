/**
 * Der Name eines neuen Whiteboards (whiteboard-canvas/02, Spec Entscheidung 3): Er wird zum
 * Dateinamen `<Name>.canvas` im Ordner neuer Boards des gewählten Bereichs. Dialog und
 * Hauptprozess prüfen mit derselben Regel. Die Regeln von Windows gelten überall, weil
 * Projektboards über Git auch auf Windows ankommen.
 */
import { childEntry, ROOT_ENTRY, type EntryPath } from '../brands'
import type { WhiteboardScope } from '../contract/whiteboard-library'
import { entryNamesAllowed } from '../workflow/paths'

/** So lang darf der Name eines neuen Boards sein, wie im Vertrag. */
const MAX_BOARD_NAME = 200

/** Wo ein neues Board entsteht: im Projekt unter `.minimap/whiteboards/`, persönlich in der Wurzel des Profilordners. */
export const NEW_BOARD_FOLDER: Readonly<Record<WhiteboardScope, EntryPath>> = {
  project: childEntry(ROOT_ENTRY, '.minimap', 'whiteboards'),
  personal: ROOT_ENTRY
}

/** Warum ein Name nicht geht: leer, kein gültiger Dateiname, oder im Bereich schon vergeben. */
type BoardNameProblem = 'empty' | 'invalid' | 'exists'

/** Der Pfad des neuen Boards relativ zur Wurzel des Bereichs, oder `undefined` für einen unbrauchbaren Namen. */
export function newBoardPath(scope: WhiteboardScope, name: string): EntryPath | undefined {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > MAX_BOARD_NAME) return undefined
  const file = `${trimmed}.canvas`
  if (!entryNamesAllowed(file, 'win32')) return undefined
  return childEntry(NEW_BOARD_FOLDER[scope], file)
}

/**
 * Ob ein Name für ein neues Board taugt. `existing` sind die Pfade der Boards des Bereichs;
 * gleich ist ein Pfad ohne Unterschied der Groß- und Kleinschreibung, wie auf Windows und macOS.
 */
export function boardNameProblem(
  scope: WhiteboardScope,
  name: string,
  existing: readonly string[]
): BoardNameProblem | undefined {
  if (!name.trim()) return 'empty'
  const path = newBoardPath(scope, name)
  if (path === undefined) return 'invalid'
  const taken = path.toLowerCase()
  return existing.some((other) => other.toLowerCase() === taken) ? 'exists' : undefined
}
