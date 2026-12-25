/**
 * Der Ordner einer Umgebung, wie jedes Öffnen ihn nimmt: Verweise aufgelöst, ein Ordner, und lesbar. Für das Fenster und
 * den Kern ohne Fenster (`open-environment.ts`) und für `minimap serve --folder` in der CLI (agenten-zugriff/47). Eine
 * eigene Datei, damit die CLI nicht das ganze Öffnen mitbringt.
 */
import { constants } from 'node:fs'
import { access, realpath, stat } from 'node:fs/promises'
import { absolutePath, type AbsolutePath } from '../../shared/brands'
import { messages } from '../../shared/i18n/current'

/** Wirft, wenn sich der Ordner nicht öffnen lässt; `claim` läuft, bevor er geprüft wird. */
export async function openableFolder(
  path: string,
  claim: (resolved: AbsolutePath) => Promise<void> = async () => {}
): Promise<AbsolutePath> {
  // Ein Ordner hat so nur einen Pfad, auch wenn ein Verweis auf ihn zeigt.
  const resolved = absolutePath(await realpath(path))
  await claim(resolved)
  if (!(await stat(resolved)).isDirectory()) throw new Error(messages().dialogs.environment.notAFolder(path))
  // Ohne diese Rechte bliebe der Explorer leer.
  await access(resolved, constants.R_OK | constants.X_OK)
  return resolved
}
