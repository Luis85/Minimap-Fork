/**
 * Die App als MCP-Prozess (Spec-Review P1-9): Mit `--minimap-mcp-server=<art>` (`src/shared/mcp/server-switch.ts`)
 * betreibt das Programm der App nur den stdio-Server „studio“, „extensions“, „minimap“, „work-contexts“ oder „folder“,
 * wie `claude` ihn aus `--mcp-config` startet (Codex aus dem `config` des Threads). Kein Zusammenbau, kein Fenster, kein Tray, keine Sperre der einzigen
 * Instanz; der Server spricht wie vorher über die Pipe mit dem laufenden Kern. Das Ende der Eingabe beendet den Prozess (`hostShell.exit` im Einstieg).
 */
import { app } from 'electron'
import { join } from 'node:path'
import type { AppPlaces } from '../adapters/folder-tools/server-run'
import { serveMcpOnProcess } from '../adapters/mcp-server-process'
import { realPlaces } from '../adapters/node-files/real-places'
import { environmentFiles } from '../adapters/node-files/text-files'
import { pathPlatform } from '../adapters/platform'
import { ripgrepFolderSearch } from '../adapters/ripgrep/folder-search'
import { credentialFilesAt } from '../adapters/app-data/setting-values'
import { personalFiles } from '../adapters/app-data/personal-files'
import { createDataFolder } from '../data-folder'
import { createToolRegistry, folderTools, folderWriteTools } from '../local-agent'
import type { McpServerKind } from '../../shared/mcp/server-switch'

/**
 * stdout gehört dem JSON-RPC-Strom: Im stdio-Transport von MCP darf der Server dort nichts schreiben, was keine
 * gültige Nachricht ist, und `claude` liest jede Zeile als Nachricht. Konsolenausgaben, die sonst auf stdout gingen
 * (etwa aus einer Bibliothek), gehen deshalb nach stderr, das der Client als Protokoll lesen darf.
 */
function keepStdoutForProtocol(): void {
  for (const level of ['log', 'info', 'debug', 'dir'] as const) console[level] = console.error
}

/** Betreibt den Server dieser Art, bis seine Eingabe endet; liefert den Code für das Ende. */
export async function runMcpServer(kind: McpServerKind): Promise<number> {
  keepStdoutForProtocol()
  // Kein Symbol im Dock, keine GPU: Der Prozess zeigt nichts.
  app.dock?.hide()
  app.disableHardwareAcceleration()
  const dataFolderOf = (places: AppPlaces) =>
    createDataFolder({
      ...{ places: realPlaces, platform: pathPlatform, personalFiles, ...places },
      // Aus dem Profil der laufenden App, nicht aus dem eigenen dieses Prozesses.
      credentialFiles: credentialFilesAt((file) => join(places.folder, file))
    })
  await serveMcpOnProcess(
    kind,
    (hooks, places) => {
      const files = { ...environmentFiles, dataFolder: dataFolderOf(places) }
      return createToolRegistry([
        ...folderTools({ files, search: ripgrepFolderSearch }),
        ...(hooks ? folderWriteTools(files, hooks) : [])
      ])
    },
    dataFolderOf
  )
  return 0
}
