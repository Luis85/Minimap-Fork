import { createHash } from 'node:crypto'
import { mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import type { AbsolutePath } from '../../../shared/brands'
import type { CaptureStore, CaptureStoreRefusal } from '../../ports/capture-store'

type FileFor = (...parts: string[]) => AbsolutePath

const unavailable: CaptureStoreRefusal = { reason: 'unavailable' }
const CAPTURE_FILE = /^cp-[0-9a-hjkmnp-tv-z]{18}\.(png|json)$/u

/**
 * Die Aufnahmen unter `userData/studio-captures/<sha256(Umgebung)>/` (design-studio/14):
 * je Aufnahme `<id>.png` und `<id>.json`, Ordner 0700, Dateien 0600. Erst die
 * vollständige Datei bekommt ihren Namen (schreiben, dann umbenennen).
 */
export function studioCaptures(file: FileFor): CaptureStore {
  const folder = (root: AbsolutePath): string[] => ['studio-captures', createHash('sha256').update(root).digest('hex')]

  async function put(path: AbsolutePath, bytes: Uint8Array | string): Promise<void> {
    const partial = `${path}.part` as AbsolutePath
    await writeFile(partial, bytes, { mode: 0o600 })
    await rename(partial, path)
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
      try {
        await mkdir(file(...parts), { recursive: true, mode: 0o700 })
        await put(file(...parts, `${info.captureId}.png`), png)
        await put(file(...parts, `${info.captureId}.json`), JSON.stringify(info))
        return { ok: true }
      } catch {
        return unavailable
      }
    },
    async remove(root, captureId) {
      if (!CAPTURE_FILE.test(`${captureId}.png`)) return unavailable
      const parts = folder(root)
      try {
        await rm(file(...parts, `${captureId}.png`), { force: true })
        await rm(file(...parts, `${captureId}.json`), { force: true })
        return { ok: true }
      } catch {
        return unavailable
      }
    }
  }
}
