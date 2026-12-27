/**
 * Dateien nur für den eigenen Nutzer in den Nutzerdaten (Token des Endpunkts `mcp-http/token-file.ts`, Client-Tokens
 * `app-data/client-token-file.ts`, Schlüssel von Remote Control `remote-control/identity.ts`): Rechte 0600, der Ordner 0700. Geschrieben über eine neue Datei mit `wx` und
 * `rename`, damit nie ein halber Inhalt und nie eine Datei mit weiteren Rechten dasteht. Unter Windows gelten die
 * Rechte des Benutzerprofils.
 */
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { WriteFailure } from '../ports/write-failure'

/**
 * Der Fehlercode des Systems, etwa `ENOSPC`, als Feld `code` eines Ergebnisses; sonst nichts vom Fehler, denn seine
 * Meldung nennt den Pfad.
 */
export function systemCode(error: unknown): { code?: string } {
  const code = error instanceof Error && 'code' in error ? error.code : undefined
  return typeof code === 'string' && /^E[A-Z0-9]+$/.test(code) ? { code } : {}
}

/** Nimmt Gruppe und anderen jedes Recht; was nicht geht, bleibt, wie es war. */
async function tighten(path: string, own: number): Promise<void> {
  const mode = await stat(path).then(
    (stats) => stats.mode,
    () => undefined
  )
  if (mode !== undefined && (mode & 0o077) !== 0) await chmod(path, own).catch(() => undefined)
}
export const tightenPrivateFile = (file: string): Promise<void> => tighten(file, 0o600)
export const tightenPrivateFolder = (folder: string): Promise<void> => tighten(folder, 0o700)

/** Schreibt `text` ganz oder gar nicht; sonst der Code, mit dem Ordner, Datei oder `rename` scheiterte. */
export async function writePrivateFile(file: string, text: string): Promise<{ ok: true } | WriteFailure> {
  const temp = `${file}.${randomUUID()}`
  try {
    await mkdir(dirname(file), { recursive: true, mode: 0o700 })
    await writeFile(temp, text, { flag: 'wx', mode: 0o600 })
    await rename(temp, file)
    return { ok: true }
  } catch (error) {
    await unlink(temp).catch(() => undefined)
    return { reason: 'write-failed', ...systemCode(error) }
  }
}
