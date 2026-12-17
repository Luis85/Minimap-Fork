/**
 * Adapter für den MCP-Server `minimap-interactions` (agent-driven-interactions/02):
 * dieselbe Pipe und dieselben Konfigurationsdateien wie das Studio
 * (`localToolHost` in `../studio-tool/host.ts`), mit eigenem Präfix, eigenem
 * Skript und nebeneinander laufenden Aufrufen, damit ein Warten weder andere
 * Aufrufe noch den Abbruch aufhält.
 *
 * Ein ausgeliefertes Paket startet keinen MCP-Prozess (Fuse `runAsNode`,
 * security/03): `server` ist dort `undefined`, die Fähigkeit bleibt aus.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { StudioToolHost } from '../../ports/studio-tool'
import { localToolHost } from '../studio-tool/host'
import serverPath from './server?modulePath'

export function interactionsToolHost(options: {
  folder: AbsolutePath
  packaged: boolean
  system: string
  execPath: string
}): StudioToolHost {
  return localToolHost({ ...options, prefix: 'minimap-interactions-', script: serverPath, ordered: false })
}
