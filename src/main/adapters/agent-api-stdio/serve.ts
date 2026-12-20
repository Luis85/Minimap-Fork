/**
 * Der Server `minimap` über stdio (agenten-zugriff/14): dieselben Werkzeuge und Antworten wie am Endpunkt, aus dem
 * Katalog (`shared/agent-api/mcp-face.ts`), mit derselben Obergrenze je Antwort (`agentApiReply`). Was ein Aufruf
 * ergibt, sagt `answer`; das Programm, das ihn startet, gibt sie (Ticket 16: über die lokale Tür zum Tor der App, mit
 * `MINIMAP_AGENT_TOKEN` aus der Umgebung). Nur die stdio-Grenze kennt das MCP-SDK, wie `inbox-stdio/transport.ts`.
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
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

/** Bedient stdin und stdout, bis stdin endet. */
export async function serveAgentApiOverStdio(parts: AgentApiStdioParts): Promise<void> {
  const server = agentApiStdioServer(parts)
  const closed = new Promise<void>((resolve) => {
    server.onclose = resolve
  })
  await server.connect(new StdioServerTransport())
  const end = () => void server.close()
  process.stdin.once('end', end)
  if (process.stdin.readableEnded) end()
  await closed
  process.stdin.off('end', end)
}
