/**
 * Der Ordner aus `X-Minimap-Folder` als offene Umgebung (mcp-server/04, 05, Spec Q18): Nur ein Ordner, der als
 * Umgebung offen ist, zählt. Verglichen wird nach dem Auflösen: `..` und Links löst `realpath` auf, Groß- und
 * Kleinschreibung vergleicht `samePath` nach den Regeln des Systems. Die Pfade offener Umgebungen sind beim Öffnen
 * schon aufgelöst (`open-environment.ts`). Ein relativer Pfad, ein zu langer oder einer, den es nicht gibt, ist keine
 * offene Umgebung.
 *
 * Davor prüft `folderHeaderRefusal` die Kopfzeile selbst: ohne sie `folder-missing`, mit einer Variable, die der Client
 * nicht erweitert hat (`${PWD}` wörtlich, etwa unter Windows in PowerShell ohne `PWD`), `folder-unexpanded`. So nennt
 * die Überwachung den Grund, statt nur „Ordner nicht offen“ (Spec Q18).
 */
import { realpath } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import { samePath, type PathPlatform } from '../../../shared/path-containment'

/** Längere Kopfzeilen weist der Endpunkt ab, ohne das Dateisystem zu fragen. */
const FOLDER_LIMIT = 4096

/** Eine Variable, die ein Client ohne Wert wörtlich stehen ließ: `${NAME}`, auch mit Vorgabe `${NAME:-…}`. */
const UNEXPANDED = /^\$\{[A-Z_][A-Z0-9_]*(:-[^}]*)?\}$/

/** Was an der Kopfzeile selbst schon nicht stimmt; `undefined`, wenn sie einen Ordner nennt. */
export function folderHeaderRefusal(folder: string | undefined): 'folder-missing' | 'folder-unexpanded' | undefined {
  if (folder === undefined || folder === '') return 'folder-missing'
  return UNEXPANDED.test(folder) ? 'folder-unexpanded' : undefined
}

/** Die offene Umgebung, die `folder` meint, oder `undefined`. */
export async function openEnvironmentOf(
  folder: string,
  open: readonly AbsolutePath[],
  platform: PathPlatform
): Promise<AbsolutePath | undefined> {
  if (folder.length > FOLDER_LIMIT || !isAbsolute(folder)) return undefined
  const real = await realpath(resolve(folder)).catch(() => undefined)
  if (real === undefined) return undefined
  return open.find((path) => samePath(path, real, platform))
}
