/**
 * Port `ExportFiles` mit `node:fs` (agent-driven-interactions/24): Die Zieldatei eines Exports entsteht als Temp-Datei
 * im selben Ordner (`wx`, nie über eine fremde) und ersetzt die alte erst mit dem Umbenennen. Scheitert ein Schritt,
 * geht die Temp-Datei weg, und eine bestehende Zieldatei bleibt, wie sie war. Ein Ordner oder ein Verweis als Ziel
 * ist `unavailable`: Ein Export ersetzt nur eine normale Datei oder legt eine neue an. Fehlt das Schreibrecht am
 * Ziel oder in seinem Ordner, ist das `denied` (I17).
 */
import { randomBytes } from 'node:crypto'
import { lstat, open, rename, rm } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { refuse } from '../../../shared/interactions/reasons'
import type { ExportFiles } from '../../ports/interaction-export'
import { codeOf, marked } from './write'

/** Ob am Ziel nichts oder eine normale Datei steht; ein Ordner, Verweis oder anderes ist kein Exportziel. */
async function replaceable(path: string): Promise<boolean> {
  try {
    return (await lstat(path)).isFile()
  } catch (error) {
    return codeOf(error) === 'ENOENT'
  }
}

async function writeThrough(temp: string, bytes: Uint8Array): Promise<void> {
  const handle = await open(temp, 'wx')
  try {
    await handle.writeFile(bytes)
    await handle.sync()
  } finally {
    await handle.close()
  }
}

/** Die Fehlercodes eines fehlenden Schreibrechts (auch ein schreibgeschütztes Laufwerk). */
const DENIED = new Set(['EACCES', 'EPERM', 'EROFS'])

/** `rename` als Schritt, damit ein Test das Ersetzen scheitern lassen kann. */
type Rename = (from: string, to: string) => Promise<void>

export function exportFiles(move: Rename = rename): ExportFiles {
  return {
    async write(path, bytes) {
      if (!isAbsolute(path) || !(await replaceable(path))) return refuse('unavailable')
      const temp = join(dirname(path), `.${basename(path)}.${randomBytes(6).toString('hex')}.tmp`)
      try {
        await marked(path, async () => {
          await writeThrough(temp, bytes)
          await move(temp, path)
        })
        return { written: true }
      } catch (error) {
        await rm(temp, { force: true }).catch(() => undefined)
        return DENIED.has(codeOf(error) ?? '') ? { reason: 'denied' } : refuse('unavailable')
      }
    }
  }
}
