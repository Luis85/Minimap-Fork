/**
 * Der MCP-Client der eigenen Schleife (ollama-integration/11) mit dem MCP-SDK: stdio startet den Befehl mit seinen
 * Argumenten ohne Shell im Ordner der Session (die Umgebung ist die sichere Auswahl des SDK plus `env` des Eintrags),
 * HTTP spricht Streamable HTTP. Jeder Fehler wird ein geschlossener Grund; ein Fehler des Servers als JSON-RPC-Fehler
 * geht wie `isError` als gemeldeter Fehler ans Modell.
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport, StreamableHTTPError } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js'
import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js'
import type { AbsolutePath } from '../../../shared/brands'
import type { McpReason, McpServer } from '../../../shared/local-agent/mcp-servers'
import type { McpCallResult, McpClients, McpConnection, McpToolInfo } from '../../ports/mcp-client'
import { callResultOf, MCP_TEXT_MAX, toolsOf } from './reply'

export interface McpClientTimes {
  /** Frist für Start und Handschlag; `npx` lädt beim ersten Start oft noch. */
  connectTimeout?: number | undefined
  /** Frist für `tools/list`. */
  listTimeout?: number | undefined
  /** Frist für einen Aufruf. */
  callTimeout?: number | undefined
}

const CLIENT = { name: 'minimap', version: '1.0.0' }
/** So viele Seiten von `tools/list` liest der Client höchstens. */
const MAX_PAGES = 20

function transportOf(server: McpServer, cwd: AbsolutePath): Transport {
  const { transport } = server
  if (transport.type === 'http') return new StreamableHTTPClientTransport(new URL(transport.url))
  return new StdioClientTransport({
    command: transport.command,
    args: [...transport.args],
    ...(transport.env && { env: { ...transport.env } }),
    cwd,
    stderr: 'ignore'
  })
}

/** Der Grund eines gescheiterten Aufrufs; der Text eines JSON-RPC-Fehlers des Servers geht ans Modell. */
function failureOf(error: unknown, signal: AbortSignal | undefined, closed: boolean): McpCallResult {
  if (signal?.aborted) return { reason: 'aborted' }
  if (closed) return { reason: 'server-exited' }
  if (error instanceof McpError) {
    if (error.code === ErrorCode.RequestTimeout) return { reason: 'timeout' }
    if (error.code === ErrorCode.ConnectionClosed) return { reason: 'server-exited' }
    return { text: error.message.slice(0, MCP_TEXT_MAX), failed: true }
  }
  // Ein HTTP-Fehler oder ein abgerissener `fetch`: Der Server ist nicht mehr erreichbar.
  if (error instanceof StreamableHTTPError || error instanceof TypeError) return { reason: 'server-exited' }
  return { reason: 'invalid-reply' }
}

function connectionOf(
  client: Client,
  times: Required<{ [K in keyof McpClientTimes]: number }>,
  state: { closed: boolean }
): McpConnection {
  async function tools(): Promise<{ value: McpToolInfo[] } | { reason: McpReason }> {
    const all: McpToolInfo[] = []
    let cursor: string | undefined
    for (let page = 0; page < MAX_PAGES; page++) {
      if (state.closed) return { reason: 'server-exited' }
      try {
        const reply: unknown = await client.listTools(cursor === undefined ? undefined : { cursor }, {
          timeout: times.listTimeout
        })
        all.push(...toolsOf(reply))
        const next = (reply as { nextCursor?: unknown }).nextCursor
        if (typeof next !== 'string') break
        cursor = next
      } catch (error) {
        const failure = failureOf(error, undefined, state.closed)
        return 'reason' in failure ? failure : { reason: 'invalid-reply' }
      }
    }
    return { value: all }
  }

  async function call(name: string, input: Readonly<Record<string, unknown>>, signal?: AbortSignal) {
    if (state.closed) return { reason: 'server-exited' as const }
    if (signal?.aborted) return { reason: 'aborted' as const }
    try {
      const reply: unknown = await client.callTool({ name, arguments: { ...input } }, undefined, {
        ...(signal && { signal }),
        timeout: times.callTimeout
      })
      return callResultOf(reply)
    } catch (error) {
      return failureOf(error, signal, state.closed)
    }
  }

  return {
    tools,
    call,
    open: () => !state.closed,
    async close() {
      if (state.closed) return
      state.closed = true
      await client.close().catch(() => undefined)
    }
  }
}

/** Der Client mit den Fristen `times`; ohne Angabe 30 s für den Start, 15 s für die Liste, 120 s je Aufruf. */
export function mcpClients(times: McpClientTimes = {}): McpClients {
  const resolved = {
    connectTimeout: times.connectTimeout ?? 30_000,
    listTimeout: times.listTimeout ?? 15_000,
    callTimeout: times.callTimeout ?? 120_000
  }
  return {
    async connect(server, cwd) {
      const client = new Client(CLIENT, { capabilities: {} })
      const state = { closed: false }
      client.onclose = () => {
        state.closed = true
      }
      try {
        await client.connect(transportOf(server, cwd), { timeout: resolved.connectTimeout })
      } catch {
        state.closed = true
        await client.close().catch(() => undefined)
        return { reason: 'server-unavailable' }
      }
      return { value: connectionOf(client, resolved, state) }
    }
  }
}
