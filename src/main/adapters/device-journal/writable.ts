import { randomUUID } from 'node:crypto'
import { access, constants, lstat, mkdir, open, unlink } from 'node:fs/promises'
import { join } from 'node:path'

/** Nur nach einem Ausfall. Ein lesbares Verzeichnis kann noch voll sein. Keine erfundene Handlung anhängen. */
export async function writable(folder: string, target?: string): Promise<boolean> {
  const path = join(folder, '.device-probe-' + randomUUID())
  try {
    await mkdir(folder, { recursive: true, mode: 0o700 })
    if (!(await lstat(folder)).isDirectory()) return false
    if (target) await access(target, constants.W_OK)
    const probe = await open(path, 'wx', 0o600)
    try {
      await probe.writeFile(Buffer.alloc(512))
      await probe.sync()
    } finally {
      await probe.close()
      await unlink(path)
    }
    return true
  } catch {
    return false
  }
}
