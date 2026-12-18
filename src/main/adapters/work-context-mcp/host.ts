/**
 * Adapter „MCP-Zugang für Arbeitsstände“ (M15, Ticket 69): dieselbe Pipe und dieselben privaten
 * Dateien wie das Studio-Werkzeug (`localToolHost`), mit eigenem Ordner in den App-Daten und
 * eigenem MCP-Prozess. Der Prozess läuft mit dem Programm der App als Node
 * (`ELECTRON_RUN_AS_NODE`); das ausgelieferte Paket schaltet das ab (Fuse `runAsNode`), dort gibt
 * es darum keinen Befehl und der Zugang bleibt beim Textweg.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { WorkContextMcpHost } from '../../ports/work-context-mcp'
import { localToolHost } from '../studio-tool/host'
import serverPath from './server?modulePath'

interface HostOptions {
  /** Der Ordner der Konfigurationsdateien in den App-Daten. */
  folder: AbsolutePath
  packaged: boolean
  /** Das System (`HostPlatform.id`): benannte Pipe oder Socket. */
  system: string
  /** Das Programm der App (`process.execPath`). */
  execPath: string
}

export function workContextMcpHost({ folder, packaged, system, execPath }: HostOptions): WorkContextMcpHost {
  return {
    server: packaged ? undefined : { command: execPath, args: [serverPath], env: { ELECTRON_RUN_AS_NODE: '1' } },
    ...localToolHost({ folder, system, prefix: 'minimap-work-contexts' })
  }
}
