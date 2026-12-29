import { createHash } from 'node:crypto'
import { readFile, readdir, stat } from 'node:fs/promises'
import * as v from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import type { CaptureStore, CaptureStoreRefusal } from '../../ports/capture-store'
import { removeDrafts, removePrivateFile, writePrivateFile } from '../private-file'

type FileFor = (...parts: string[]) => AbsolutePath

const unavailable: CaptureStoreRefusal = { reason: 'unavailable' }
const CAPTURE_FILE = /^cp-[0-9a-hjkmnp-tv-z]{18}\.(png|json)$/u
/** Die Angaben einer Aufnahme, wie sie hier liegen; `noteId` erst, wenn ihre Rückmeldung gespeichert ist. */
const storedInfo = v.looseObject({ noteId: v.optional(v.string()) })

const readInfo = async (path: AbsolutePath) => {
  const text = await readFile(path, 'utf8').catch(() => undefined)
  if (text === undefined) return undefined
  try {
    const parsed = v.safeParse(storedInfo, JSON.parse(text))
    return parsed.success ? parsed.output : undefined
  } catch {
    return undefined
  }
}

/**
 * Die Aufnahmen unter `userData/studio-captures/<sha256(Umgebung)>/` (design-studio/14):
 * je Aufnahme `<id>.png` und `<id>.json`, Ordner 0700, Dateien 0600. Erst die
 * vollständige Datei bekommt ihren Namen (schreiben, dann umbenennen). Die
 * Rückmeldung einer Aufnahme steht als `noteId` in ihren Angaben, nie in der
 * Datei der Rückmeldung (S7).
 */
export function studioCaptures(file: FileFor): CaptureStore {
  const folder = (root: AbsolutePath): string[] => ['studio-captures', createHash('sha256').update(root).digest('hex')]

  async function put(path: AbsolutePath, bytes: Uint8Array | string): Promise<void> {
    const written = await writePrivateFile(path, bytes)
    if ('reason' in written) throw new Error(written.reason)
  }

  async function remove(root: AbsolutePath, captureId: string): Promise<{ ok: true } | CaptureStoreRefusal> {
    if (!CAPTURE_FILE.test(`${captureId}.png`)) return unavailable
    const parts = folder(root)
    // Das Bild zuerst: Solange die Angaben stehen, lässt sich eine halb entfernte Aufnahme noch finden.
    const isGone =
      (await removePrivateFile(file(...parts, `${captureId}.png`))) &&
      (await removePrivateFile(file(...parts, `${captureId}.json`)))
    return isGone ? { ok: true } : unavailable
  }

  return {
    async usage(root) {
      const parts = folder(root)
      const entries = await readdir(file(...parts), { withFileTypes: true }).catch((error: NodeJS.ErrnoException) =>
        error.code === 'ENOENT' ? [] : undefined
      )
      if (!entries) return unavailable
      let total = 0
      for (const entry of entries) {
        if (!entry.isFile() || !CAPTURE_FILE.test(entry.name)) continue
        const info = await stat(file(...parts, entry.name)).catch(() => undefined)
        total += info?.size ?? 0
      }
      return total
    },
    async save(root, info, png) {
      const parts = folder(root)
      // Eine Aufnahme, die ein Absturz unterbrach, hat keinen Namen, unter dem sie noch jemand schreibt oder entfernt.
      await removeDrafts(file(...parts), (name) => CAPTURE_FILE.test(name))
      try {
        await put(file(...parts, `${info.captureId}.png`), png)
        await put(file(...parts, `${info.captureId}.json`), JSON.stringify(info))
        return { ok: true }
      } catch {
        return unavailable
      }
    },
    remove,
    async link(root, captureId, noteId) {
      if (!CAPTURE_FILE.test(`${captureId}.json`)) return unavailable
      const path = file(...folder(root), `${captureId}.json`)
      const info = await readInfo(path)
      if (!info) return { ok: true }
      try {
        await put(path, JSON.stringify({ ...info, noteId }))
        return { ok: true }
      } catch {
        return unavailable
      }
    },
    async removeLinked(root, noteId) {
      const parts = folder(root)
      const entries = await readdir(file(...parts)).catch((error: NodeJS.ErrnoException) =>
        error.code === 'ENOENT' ? [] : undefined
      )
      if (!entries) return unavailable
      for (const name of entries) {
        if (!name.endsWith('.json') || !CAPTURE_FILE.test(name)) continue
        const info = await readInfo(file(...parts, name))
        if (info?.noteId !== noteId) continue
        const removed = await remove(root, name.slice(0, -'.json'.length))
        if ('reason' in removed) return removed
      }
      return { ok: true }
    }
  }
}
