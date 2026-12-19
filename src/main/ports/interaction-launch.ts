/**
 * Port „Interaktionen beim Start“ (agent-driven-interactions/02, Q75): Der
 * native Claude-Adapter fragt vor jedem Lauf, ob die Umgebung den MCP-Server
 * `minimap-interactions` bekommt. Ohne Antwort (aus, nicht aktiviert, Build
 * ohne Server) startet der Lauf genau wie bisher. Mit Antwort bekommt er den
 * Eintrag des Servers mit einem Token nur für diesen Lauf (`servers`, für
 * `mcp_set_servers` über stdin) und dieselbe Angabe als Datei für
 * `--mcp-config`; `release` entzieht das Token und löscht die Datei, sobald
 * der Lauf endet.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { InteractionsMcpServers } from '../../shared/interactions/mcp'

export interface InteractionRun {
  /** Der Arbeitsordner des Laufs; er bestimmt die Umgebung. */
  cwd: AbsolutePath
  sessionId: SessionId
  runId: string
}

export interface PreparedInteractions {
  configPath: AbsolutePath
  servers: InteractionsMcpServers
  release(): Promise<void>
}

export interface InteractionLaunch {
  /** Wirft nie: Ein Fehler steht im Protokoll der App, der Lauf startet dann ohne den Server. */
  prepare(run: InteractionRun): Promise<PreparedInteractions | undefined>
}
