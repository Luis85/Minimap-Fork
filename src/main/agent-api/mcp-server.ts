/**
 * Der Server `minimap` am MCP-Endpunkt (agenten-zugriff/14): Werkzeuge und Antworten aus dem Katalog
 * (`shared/agent-api/mcp-face.ts`), jeder Aufruf durch das Tor (`./gate.ts`). Den Aufrufer erkennt `callerOf` aus dem
 * Werkzeugaufruf (Kopfzeilen, Token; Ticket 15). Eingehängt wird er im Zusammenbau, solange sein Schalter
 * `mcpServerMinimap` an ist (`src/main/app/agent-api-parts.ts`).
 *
 * `tools/list` nennt eine Auswahl dessen, was der Aufrufer sieht, und die zwei festen Werkzeuge
 * (`shared/agent-api/fixed-tools.ts`, agenten-zugriff/41): ohne die Operationen einer Erweiterung, die für seine Umgebung aus ist
 * (agenten-zugriff/24).
 *
 * Auch eine unpassende Eingabe und ein unbekanntes Werkzeug kommen als `isError` mit Grund, nicht als Fehler des
 * Protokolls (`-32602`): Der Port `McpToolServer` wirft nie, und das Modell kann so selbst nachbessern.
 */
import { answerTool, servedTools, shownTool } from '../../shared/agent-api/fixed-tools'
import { AGENT_API_SERVER } from '../../shared/agent-api/server-identity'
import type { McpToolAsker, McpToolServer } from '../ports/mcp-endpoint'
import type { AgentApiGate, CallerOf } from './gate'

interface MinimapServerParts {
  gate: Pick<AgentApiGate, 'answer' | 'available' | 'onAvailableChange' | 'operations'>
  callerOf: CallerOf
}

export function minimapMcpServer(parts: MinimapServerParts): McpToolServer {
  const { gate } = parts
  const seenBy = (asker?: McpToolAsker) => gate.available(asker ? parts.callerOf(asker) : { reason: 'no-caller' })
  return {
    ...AGENT_API_SERVER,
    tools: (asker) => servedTools(seenBy(asker)),
    onToolsChanged: (listener) => gate.onAvailableChange(listener),
    shownTool: (call) => shownTool(gate.operations, call.tool, call.arguments),
    call: (call) =>
      answerTool(call.tool, call.arguments, {
        operations: gate.operations,
        available: () => seenBy(call),
        ask: (operation, input) =>
          gate.answer({
            // Ein unbekannter Name nennt keine Operation; `view.show` statt `view_show` auch nicht.
            operation: operation?.id ?? '',
            caller: parts.callerOf(call),
            input,
            folder: call.folder,
            signal: call.signal
          })
      })
  }
}
