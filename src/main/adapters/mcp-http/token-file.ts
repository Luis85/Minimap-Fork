/**
 * Die Datei mit dem Token des MCP-Endpunkts (mcp-server/03, Port `McpTokenFile`, Q9): in den Nutzerdaten, nie im
 * Ordner einer Umgebung. Geschrieben über eine neue Datei mit Rechten 0600 und `rename`, damit nie ein halber Token
 * und nie eine Datei mit weiteren Rechten dasteht; der Ordner bekommt 0700. Unter Windows gelten die Rechte des
 * Benutzerprofils.
 */
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { McpTokenFile } from '../../ports/mcp-endpoint'

export function nodeMcpTokenFile(file: string): McpTokenFile {
  return {
    read: () =>
      readFile(file, 'utf8').then(
        (text) => text.trim(),
        () => undefined
      ),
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
