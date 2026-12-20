/**
 * Der Server `minimap` über stdio (agenten-zugriff/14): dieselben Werkzeuge und Antworten wie am Endpunkt, aus dem
 * Katalog (`shared/agent-api/mcp-face.ts`), mit derselben Obergrenze je Antwort (`agentApiReply`). Was ein Aufruf
 * ergibt, sagt `answer`. Der Transport an stdin und stdout fehlt noch: Kein Programm startet den Server über stdio
 * (der Schalter `--minimap-mcp-server=minimap` oder `minimap mcp` kommt mit dem Ticket, das ihn startet, siehe die
 * Kommentare in agenten-zugriff/14). Nur diese Grenze kennt das MCP-SDK, wie `inbox-stdio/transport.ts`.
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import type { OperationCatalog } from '../../../shared/agent-api/define-operation'
import {
  AGENT_API_SERVER,
  agentApiReply,
  agentApiTools,
  operationOfTool,
  type AgentApiAnswer
} from '../../../shared/agent-api/mcp-face'
import { mcpContent } from '../../../shared/mcp/tool-content'

interface AgentApiStdioParts {
  operations: OperationCatalog
  /** Der Aufruf einer Operation des Katalogs; eine unbekannte kommt mit leerer Kennung. */
  answer(operation: string, input: unknown): Promise<AgentApiAnswer>
}

/** Ein SDK-Server mit den Werkzeugen des Katalogs; ohne Transport, damit Tests ihn im Speicher verbinden. */
export function agentApiStdioServer(parts: AgentApiStdioParts): Server {
  const tools = agentApiTools(parts.operations).map((tool) => ({
    ...tool,
    inputSchema: { ...tool.inputSchema, type: 'object' as const },
    outputSchema: { ...tool.outputSchema, type: 'object' as const }
  }))
  const server = new Server(AGENT_API_SERVER, { capabilities: { tools: {} } })
  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools }))
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const operation = operationOfTool(parts.operations, params.name)
    const reply = agentApiReply(await parts.answer(operation?.id ?? '', params.arguments ?? {}))
    return {
      isError: reply.isError,
      structuredContent: reply.structured,
      content: mcpContent(reply.text, reply.images)
    }
  })
  return server
}
