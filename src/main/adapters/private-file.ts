/**
 * Der eine Weg für Dateien nur für den eigenen Nutzer in den Nutzerdaten (remote-control/381), etwa Tokens, Schlüssel,
 * Zugangsdaten, Modellkontexte und Aufnahmen: Rechte 0600, der Ordner 0700. Geschrieben über eine neue Datei mit `wx` und
 * `rename`, damit nie ein halber Inhalt und nie eine Datei mit weiteren Rechten dasteht; mit `fsync` für Datei und Ordner,
 * damit ein Stromausfall keinen gespeicherten Entzug zurücknimmt (agenten-zugriff/59). Unter Windows gelten die
 * Rechte des Benutzerprofils. Bestände, die sofort und der Reihe nach stehen müssen, schreibt `app-data/json-file.ts`;
 * ein Regeltest hält andere Schreiber fern (`tests/lint/schreibwege.test.ts`).
 */
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, open, stat, unlink } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { WriteFailure } from '../ports/write-failure'
import { renameWithRetry } from './rename-with-retry'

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

/**
 * So antwortet ein Dateisystem, das kein `fsync` kennt; jeder andere Fehler heißt, dass die Bytes nicht sicher stehen.
 * `EISDIR` macht libuv unter Windows aus „ungültige Funktion“, etwa auf manchen Netzlaufwerken.
 */
const WITHOUT_SYNC = new Set(['EINVAL', 'EISDIR', 'ENOSYS', 'ENOTSUP', 'EOPNOTSUPP'])

async function writeThrough(temp: string, content: string | Uint8Array): Promise<void> {
  const handle = await open(temp, 'wx', 0o600)
  try {
    await handle.writeFile(content)
    await handle.sync().catch((error: unknown) => {
      if (!WITHOUT_SYNC.has(systemCode(error).code ?? '')) throw error
    })
  } finally {
    await handle.close()
  }
}

/** Macht das Umbenennen darin dauerhaft. Unter Windows lässt sich ein Ordner so nicht sichern; dort bleibt es aus. */
async function syncFolder(folder: string): Promise<void> {
  const handle = await open(folder, 'r').catch(() => undefined)
  await handle?.sync().catch(() => undefined)
  await handle?.close().catch(() => undefined)
}

/** Schreibt `content` ganz oder gar nicht; sonst der Code, mit dem Ordner, Datei oder `rename` scheiterte. */
export async function writePrivateFile(
  file: string,
  content: string | Uint8Array
): Promise<{ ok: true } | WriteFailure> {
  const temp = `${file}.${randomUUID()}`
  try {
    await mkdir(dirname(file), { recursive: true, mode: 0o700 })
    await writeThrough(temp, content)
    await renameWithRetry(temp, file)
    await syncFolder(dirname(file))
    return { ok: true }
  } catch (error) {
    await unlink(temp).catch(() => undefined)
    return { reason: 'write-failed', ...systemCode(error) }
  }
}
