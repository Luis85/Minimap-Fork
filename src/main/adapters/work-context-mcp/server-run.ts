/**
 * Der MCP-Prozess „minimap-work-contexts“ (M15, Ticket 69): hat selbst keine Rechte, liest und
 * schreibt keinen Bestand. Beim Start verbindet er sich mit der Pipe des Gateways, löst das Token
 * einmal ein (mit `pid`, `ppid`, `cwd`) und löscht es aus seiner Umgebung; danach reicht er jeden
 * Werkzeugaufruf über diese Verbindung weiter. Nur die stdio-Grenze kennt das MCP-SDK; Identität
 * und Rechte entscheidet der Hauptprozess.
 */
import type { Readable, Writable } from 'node:stream'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import * as v from 'valibot'
import {
  MCP_PIPE_VARIABLE,
  MCP_TOKEN_VARIABLE,
  mcpPipeReplySchema,
  type McpRefusal
} from '../../../shared/work-contexts/mcp-access'
import { pipeClient, type PipeSend } from '../studio-tool/pipe-client'
import { workContextTools } from './tools'

type Answer = { reply: unknown } | { reason: McpRefusal }

interface ServerIo {
  /** Die Umgebung des Prozesses; das Token wird daraus gelöscht. */
  env: Record<string, string | undefined>
  stdin: Readable
  stdout: Writable
  pid: number
  ppid: number
  cwd: string
}

function gatewayAt(address: string): Promise<PipeSend<Answer> | undefined> {
  return pipeClient<Answer>(
    address,
    (value) => {
      const read = v.safeParse(mcpPipeReplySchema, value)
      if (!read.success || read.output.id === null) return undefined
      const { id, ...answer } = read.output
      return { id, answer }
    },
    { reason: 'gateway-gone' }
  )
}

/** Das Ergebnis für den Agenten: Wert oder Grund, strukturiert und als Text. */
function result(answer: Answer) {
  const reply = 'reply' in answer ? answer.reply : answer
  const data = typeof reply === 'object' && reply !== null ? (reply as Record<string, unknown>) : {}
  const error = !('value' in data)
  return {
    isError: error,
    structuredContent: data,
    content: [{ type: 'text' as const, text: JSON.stringify(error ? data : data['value']) }]
  }
}

/** Bedient MCP über `stdin` und `stdout`, bis die Eingabe endet. */
export async function runWorkContextServer(io: ServerIo): Promise<void> {
  const address = io.env[MCP_PIPE_VARIABLE]
  const token = io.env[MCP_TOKEN_VARIABLE]
  delete io.env[MCP_TOKEN_VARIABLE]
  const send = address ? await gatewayAt(address) : undefined
  const redeemed: Promise<Answer> = !token
    ? Promise.resolve({ reason: 'no-token' })
    : !send
      ? Promise.resolve({ reason: 'gateway-unreachable' })
      : send({ op: 'redeem', token, pid: io.pid, ppid: io.ppid, cwd: io.cwd })
  const server = new Server({ name: 'minimap-work-contexts', version: '1.0.0' }, { capabilities: { tools: {} } })
  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: workContextTools }))
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const bound = await redeemed
    if ('reason' in bound) return result(bound)
    return result(await send!({ op: 'call', tool: params.name, input: params.arguments ?? {} }))
  })
  const closed = new Promise<void>((resolve) => {
    server.onclose = resolve
  })
  await server.connect(new StdioServerTransport(io.stdin, io.stdout))
  const end = () => void server.close()
  io.stdin.once('end', end)
  if (io.stdin.readableEnded) end()
  await closed
  io.stdin.off('end', end)
  // Endet der Prozess, endet die Verbindung und mit ihr die Bindung.
  send?.close()
}
