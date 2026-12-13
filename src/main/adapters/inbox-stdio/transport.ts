import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import * as v from 'valibot'
import { inboxSummary } from './summary'
import type { InboxConnection } from '../../ports/inbox-host'

const response = v.union([
  v.strictObject({ value: v.unknown() }),
  v.strictObject({
    reason: v.picklist([
      'invalid_input',
      'unsupported_version',
      'unauthorized',
      'revoked',
      'missing',
      'conflict',
      'unavailable',
      'busy',
      'expired',
      'limit_reached',
      'uncertain'
    ])
  })
])
interface Descriptor {
  name: string
  description: string
  inputSchema: object
}

// Nur die stdio-Grenze kennt das MCP-SDK. Das Protokoll transportiert weder
// Identität noch eine administrative Freigabe als Teil des Werkzeugaufrufs.
export async function serveInbox(connection: InboxConnection, tools: readonly Descriptor[]) {
  const server = new Server({ name: 'minimap-inbox', version: '2.0.0' }, { capabilities: { tools: {} } })
  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: tools.map((tool) => ({
      ...tool,
      inputSchema: { ...tool.inputSchema, type: 'object' as const }
    }))
  }))
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const result = await connection.request({ name: params.name, arguments: params.arguments ?? {} })
    const parsed = v.safeParse(response, result)
    const data = parsed.success ? parsed.output : { reason: 'unavailable' }
    const error = 'reason' in data
    return {
      isError: error,
      structuredContent: data,
      content: [{ type: 'text' as const, text: error ? data.reason : inboxSummary(data.value) }]
    }
  })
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
