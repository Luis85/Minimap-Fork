/**
 * Der Katalog der Agenten-API (agenten-zugriff/14, ADR 0034): jede Operation einmal, nach Anwendungsfällen. Das
 * Werkzeug des MCP-Servers `minimap` (`./mcp-face.ts`) und der Befehl der CLI (Ticket 16) entstehen daraus; den
 * Handler je Operation verlangt das Register im Hauptprozess (`src/main/agent-api/handlers.ts`) beim Übersetzen.
 *
 * Noch ohne Operationen des Fachs: `view.windows` und `view.show` kommen mit agenten-zugriff/08, `view.capture` mit
 * 09. Eine neue Operation folgt dem Rezept `docs/howto/neue-operation-der-agenten-api.md`.
 */
import type { AgentOperation } from './define-operation'

export { AGENT_API_VERSION } from './define-operation'

/** Alle Operationen; die Reihenfolge ist die von `tools/list`. */
export const AGENT_OPERATIONS = [] as const satisfies readonly AgentOperation[]

export type AgentOperations = typeof AGENT_OPERATIONS
