import type { McpEndpointStateName } from '../../mcp/endpoint'

/**
 * Der MCP-Endpunkt (mcp-server/03): sein Zustand als Wort (Q3) und der eine Hinweis beim Start (Q20). Die Gruppe
 * „MCP-Server“ der Einstellungen (Ticket 07) ergänzt hier ihre Texte.
 */
export const mcpServer = {
  /** Je Zustand das Wort; wo ein Port dazugehört, mit ihm. */
  states: {
    off: () => 'aus',
    starting: () => 'startet',
    running: (port: number) => `läuft auf Port ${port}`,
    'port-in-use': () => 'Port belegt',
    'bind-failed': () => 'fehlgeschlagen',
    stopped: () => 'gestoppt'
  } satisfies Record<McpEndpointStateName, (port: number) => string>,
  /** „Mit der App starten“ traf auf einen belegten Port: einmal je Start, ruhig. */
  startupPortInUse: (port: number) => `MCP-Endpunkt nicht gestartet: Port ${port} belegt`,
  startupPortInUseDetail: 'Einen anderen Port wählst du unter Einstellungen → MCP-Server.'
}

export type McpServerMessages = typeof mcpServer
