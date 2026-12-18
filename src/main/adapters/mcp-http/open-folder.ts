/**
 * Der Ordner aus `X-Minimap-Folder` als offene Umgebung (mcp-server/04, 05, Spec Q18): Nur ein Ordner, der als
 * Umgebung offen ist, zählt. Verglichen wird nach dem Auflösen: `..` und Links löst `realpath` auf, Groß- und
 * Kleinschreibung vergleicht `samePath` nach den Regeln des Systems. Die Pfade offener Umgebungen sind beim Öffnen
 * schon aufgelöst (`open-environment.ts`). Ein relativer Pfad, ein zu langer oder einer, den es nicht gibt, ist keine
 * offene Umgebung.
 */
import { realpath } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import { samePath, type PathPlatform } from '../../../shared/path-containment'

/** Längere Kopfzeilen weist der Endpunkt ab, ohne das Dateisystem zu fragen. */
const FOLDER_LIMIT = 4096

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
