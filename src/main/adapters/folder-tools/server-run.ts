/**
 * Der MCP-Prozess „folder“ (agent-inbox/17): Minimaps Ordnerwerkzeuge für einen Agenten-Turn, dessen Anbieter sein
 * eigenes Lesen nicht auf den Arbeitsordner begrenzen kann. Der Anbieter startet ihn je Turn; den Ordner setzt Minimap
 * über die Umgebung. Ohne lesbaren Ordner endet der Prozess vor der ersten Antwort, und der Turn beginnt nicht.
 *
 * Eine Abweisung trägt ihren Grund auch in `structuredContent`: An `outside` erkennt der Adapter des Anbieters, dass der
 * Turn etwas wollte, das er nicht darf.
 */
import { realpath } from 'node:fs/promises'
import { absolutePath, type AbsolutePath } from '../../../shared/brands'
import { toolReasonMessage } from '../../../shared/local-agent/tools'
import { FOLDER_SERVER_NAME, FOLDER_SERVER_VARIABLE } from '../../../shared/mcp/folder-server'
import { answerMcpLine } from '../../../shared/mcp/stdio-server'
import type { ToolRegistry } from '../../ports/local-tools'
import { serveMcpLines, type McpLineIo } from '../mcp-lines'

interface ServerIo extends McpLineIo {
  env: Readonly<Record<string, string | undefined>>
}

async function call(registry: ToolRegistry, folder: AbsolutePath, tool: string, input: unknown) {
  const step = await registry.call(tool, input, { folder })
  // Ein Werkzeug mit Freigabe gehört nicht in diesen Server: Hier fragt niemand.
  const result = step.kind === 'result' ? step.result : ({ reason: 'denied' } as const)
  if ('reason' in result) return { reason: result.reason, text: toolReasonMessage(result.reason) }
  return { ok: true, text: result.text, ...(result.images && { images: result.images }) } as const
}

export async function runFolderToolsServer(io: ServerIo, registry: ToolRegistry): Promise<void> {
  const named = io.env[FOLDER_SERVER_VARIABLE]
  const folder = named ? await realpath(named).catch(() => undefined) : undefined
  if (folder === undefined) return
  const tools = registry
    .list()
    .filter(({ approval }) => approval === 'none')
    .map(({ name, description, inputSchema }) => ({
      name,
      description,
      inputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false }
    }))
  await serveMcpLines(io, (line) =>
    answerMcpLine(line, {
      name: FOLDER_SERVER_NAME,
      tools,
      call: (tool, input) => call(registry, absolutePath(folder), tool, input)
    })
  )
}
