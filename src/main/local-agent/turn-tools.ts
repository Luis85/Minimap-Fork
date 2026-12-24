/**
 * Die Werkzeuge eines Agenten-Turns in der eigenen Schleife (agent-inbox/61): die Ordnerwerkzeuge, mit Schreibrecht dazu
 * `edit_file` und `write_file`, in V2 der Inbox auch deren vier Werkzeuge über das Programm `minimap-inbox`. Eine Shell
 * und die selbst eingetragenen MCP-Server gibt es nicht: Beides bräuchte eine Rückfrage, und niemand antwortet.
 */
import * as v from 'valibot'
import { managedInboxTools } from '../../shared/agent-provider'
import type { AbsolutePath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import { inboxServerEntry } from '../../shared/mcp/inbox-server'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { FolderSearch } from '../ports/folder-search'
import type { TurnToolSource } from '../ports/local-tools'
import type { McpClients, McpConnection } from '../ports/mcp-client'
import { folderTools } from './folder-tools'
import { createToolRegistry, defineTool, resultStep, type LocalTool } from './registry'
import { folderWriteTools } from './write-tools'

interface TurnToolPorts {
  files: EnvironmentFiles
  search: FolderSearch
  clients: McpClients
  /** Das mitgelieferte Programm der Inbox-Werkzeuge; fehlt es, beginnt kein Turn in V2. */
  inboxProgram: () => Promise<string | undefined>
}

interface InboxTools {
  tools: LocalTool[]
  connection: McpConnection
}

const input = v.optional(v.record(v.string(), v.unknown()), () => ({}))

/** Die vier Werkzeuge der Inbox; fehlt eines, `undefined`. */
async function inboxTools(connection: McpConnection): Promise<LocalTool[] | undefined> {
  const listed = await connection.tools()
  if ('reason' in listed) return undefined
  const found = managedInboxTools.flatMap((name) => listed.value.filter((tool) => tool.name === name).slice(0, 1))
  if (found.length !== managedInboxTools.length) return undefined
  return found.map(({ name, description, inputSchema }) =>
    defineTool({
      name,
      description,
      input,
      schema: inputSchema,
      source: 'inbox',
      approval: 'none',
      run: async (args, context) => resultStep(await connection.call(name, args, context.signal))
    })
  )
}

export function turnTools({ files, search, clients, inboxProgram }: TurnToolPorts): TurnToolSource {
  /** Startet das Programm der Inbox mit dem Beleg des Turns in seiner Umgebung. */
  async function inboxOf(
    folder: AbsolutePath,
    handle: string
  ): Promise<InboxTools | Refused<'invalid-input' | 'failed'>> {
    const program = await inboxProgram().catch(() => undefined)
    const entry = program ? inboxServerEntry(program, folder) : undefined
    if (!entry) return { reason: 'invalid-input' }
    const transport = { type: 'stdio' as const, ...entry, env: { MINIMAP_INBOX_TURN: handle } }
    const connected = await clients.connect({ name: 'minimap-inbox', transport }, folder)
    if ('reason' in connected) return { reason: 'failed' }
    const tools = await inboxTools(connected.value)
    if (tools) return { tools, connection: connected.value }
    await connected.value.close()
    return { reason: 'failed' }
  }

  return async ({ folder, writes, handle }) => {
    const inbox = handle === undefined ? undefined : await inboxOf(folder, handle)
    if (inbox && 'reason' in inbox) return inbox
    return {
      registry: createToolRegistry([
        ...folderTools({ files, search }),
        ...(writes ? folderWriteTools(files) : []),
        ...(inbox?.tools ?? [])
      ]),
      close: async () => inbox?.connection.close()
    }
  }
}
