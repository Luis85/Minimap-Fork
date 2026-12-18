/**
 * Die App als MCP-Prozess (Spec-Review P1-9): Mit `--minimap-mcp-server=<art>` (`src/shared/mcp/server-switch.ts`)
 * betreibt das Programm der App nur den stdio-Server „studio“ oder „extensions“, wie `claude` ihn aus `--mcp-config`
 * startet. Kein Zusammenbau, kein Fenster, kein Tray, keine Sperre der einzigen Instanz; der Server spricht wie
 * vorher über die Pipe mit dem laufenden Kern. Das Ende der Eingabe beendet den Prozess (`hostShell.exit` im Einstieg).
 */
import { app } from 'electron'
import { serveMcpOnProcess } from '../adapters/mcp-server-process'
import type { McpServerKind } from '../../shared/mcp/server-switch'

/** Betreibt den Server dieser Art, bis seine Eingabe endet; liefert den Code für das Ende. */
export async function runMcpServer(kind: McpServerKind): Promise<number> {
  // Kein Symbol im Dock, keine GPU: Der Prozess zeigt nichts.
  app.dock?.hide()
  app.disableHardwareAcceleration()
  await serveMcpOnProcess(kind)
  return 0
}
