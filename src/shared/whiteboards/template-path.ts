/**
 * Wo Vorlagen liegen (whiteboard-vorlagen/01, Entscheidungen 1 und 2): je Speicherbereich ein
 * eigener Ordner unter der Wurzel, im Projekt `.minimap/whiteboards/templates/` (über Git geteilt),
 * persönlich `templates/` im Profilordner der Boards. Eine Vorlage ist eine eigene `.canvas`-Datei,
 * unabhängig von ihrer Quelle; ihr Name steht im Index des Bereichs, der Dateiname bleibt beim
 * Umbenennen. Was in diesem Ordner liegt, ist kein Board.
 */
import { childEntry, ROOT_ENTRY, type EntryPath } from '../brands'
import type { WhiteboardScope } from '../contract/whiteboard-library'
import { entryNamesAllowed } from '../workflow/paths'

/** So lang darf der Name einer Vorlage sein, wie im Vertrag. */
const MAX_TEMPLATE_NAME = 200

/** Der Ordner der Vorlagen relativ zur Wurzel des Bereichs. */
export const TEMPLATE_FOLDER: Readonly<Record<WhiteboardScope, EntryPath>> = {
  project: childEntry(ROOT_ENTRY, '.minimap', 'whiteboards', 'templates'),
  personal: childEntry(ROOT_ENTRY, 'templates')
}

/** Der Pfad einer neuen Vorlage, oder `undefined` für einen unbrauchbaren Namen. */
export function newTemplatePath(scope: WhiteboardScope, name: string): EntryPath | undefined {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > MAX_TEMPLATE_NAME) return undefined
  const file = `${trimmed}.canvas`
  if (!entryNamesAllowed(file, 'win32')) return undefined
  return childEntry(TEMPLATE_FOLDER[scope], file)
}

/** Ob der Pfad im Ordner der Vorlagen liegt; Groß- und Kleinschreibung zählt nicht, wie auf Windows. */
export function inTemplateFolder(scope: WhiteboardScope, path: string): boolean {
  return path.toLowerCase().startsWith(`${TEMPLATE_FOLDER[scope].toLowerCase()}/`)
}

/** Ob der Name unter den Vorlagen schon vergeben ist, ohne Unterschied der Groß- und Kleinschreibung. */
export function templateNameTaken(
  templates: readonly { id: string; name: string }[],
  name: string,
  except?: string
): boolean {
  const wanted = name.trim().toLocaleLowerCase()
  return templates.some((template) => template.id !== except && template.name.toLocaleLowerCase() === wanted)
}
