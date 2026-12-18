/**
 * Die Datei mit dem Token des MCP-Endpunkts (mcp-server/03, Port `McpTokenFile`, Q9): in den Nutzerdaten, nie im
 * Ordner einer Umgebung. Geschrieben über eine neue Datei mit Rechten 0600 und `rename`, damit nie ein halber Token
 * und nie eine Datei mit weiteren Rechten dasteht; der Ordner bekommt 0700. Eine vorhandene Datei, die andere lesen
 * dürfen (etwa von Hand angelegt), bekommt beim Lesen 0600. Unter Windows gelten die Rechte des Benutzerprofils.
 */
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { McpTokenFile } from '../../ports/mcp-endpoint'

/** Nimmt Gruppe und anderen jedes Recht; was nicht geht, bleibt, wie es war (der Token gilt trotzdem). */
async function tighten(file: string): Promise<void> {
  const mode = await stat(file).then(
    (stats) => stats.mode,
    () => undefined
  )
  if (mode !== undefined && (mode & 0o077) !== 0) await chmod(file, 0o600).catch(() => undefined)
}

export function nodeMcpTokenFile(file: string): McpTokenFile {
  return {
    async read() {
      const text = await readFile(file, 'utf8').catch(() => undefined)
      if (text === undefined) return undefined
      await tighten(file)
      return text.trim()
    },
    async write(token) {
      const temp = `${file}.${randomUUID()}`
      try {
        await mkdir(dirname(file), { recursive: true, mode: 0o700 })
        await writeFile(temp, `${token}\n`, { flag: 'wx', mode: 0o600 })
        await rename(temp, file)
        return { ok: true }
      } catch {
        await unlink(temp).catch(() => undefined)
        return { reason: 'write-failed' }
      }
    }
  }
}
