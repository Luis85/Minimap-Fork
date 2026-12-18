/**
 * Die erfundenen Daten des Clickdummys mcp-server/02: das Bild der Überwachung in der Form des Vertrags (seit 07 zeigt
 * die echte Gruppe es über den falschen Transport, siehe `endpunkt.ts`) und die Projektdatei `.mcp.json` mit ihren
 * Einträgen und Diffs in der Form des Vertrags (seit 08 zeigt die echte Gruppe sie, siehe `projekt.ts`). Was die App
 * schreiben würde, steht im Protokoll des Panels.
 */
import type { McpServerName } from '@src/shared/mcp/endpoint'
import type { McpCallEntry, McpClientEntry, McpMonitorSnapshot } from '@src/shared/mcp/monitor'
import type { ProjectEntries, ProjectEntryState, ProjectFileStatus } from '@src/shared/mcp/project-setup'
import { lineDiff } from '@src/shared/util/line-diff'

/** Die Server, die nach außen gehen und einen Projekteintrag haben (Q2, Q13). */
export type SharedServer = McpServerName
export const SHARED_SERVERS: readonly SharedServer[] = ['extensions', 'inbox']

export type EntryState = ProjectEntryState

export interface ProjectFile {
  exists: boolean
  entries: ProjectEntries
}

export const DEFAULT_PORT = 47615
/** In der Form des echten Tokens (`mm_` und 43 Zeichen base64url). */
export const TOKEN = 'mm_7Qf2xK9vR4tLp8WbN3cZ6hJdQe1Ys5Ua0Ig7Ko2Mn4P'

const TOOLS: Record<SharedServer, readonly string[]> = {
  extensions: [
    'scaffold_extension',
    'validate_manifest',
    'build_extension',
    'reload_extension',
    'extension_status',
    'describe_api',
    'list_events'
  ],
  inbox: [
    'register_agent',
    'list_inbox',
    'read_message',
    'send_message',
    'reply',
    'ask_question',
    'answer_question',
    'claim_job',
    'finish_job',
    'attach_artifact',
    'search_inbox',
    'agent_status'
  ]
}

const CLIENTS: readonly (readonly [string, string])[] = [
  ['claude-code', '2.4.1'],
  ['codex-cli', '0.48.0']
]
const LONG_CLIENT = 'claude-code (Terminal im Ordner ~/code/nordlicht/packages/eine-sehr-lange-paketbezeichnung)'

/** Heute 10:42 minus `minutes`. */
const time = (minutes: number): number => new Date().setHours(10, 42 - minutes, 0, 0)

function calls(id: SharedServer, count: number): McpCallEntry[] {
  const tools = TOOLS[id]
  return Array.from({ length: count }, (_, index) => ({
    tool: tools[(index * 3) % tools.length]!,
    at: time(index),
    durationMs: 12 + ((index * 37) % 380),
    outcome: index === 2 ? 'folder-not-open' : index === 9 ? 'tool-failed' : 'ok'
  }))
}

function clients(server: SharedServer, count: number, first: number, long: boolean): McpClientEntry[] {
  return Array.from({ length: count }, (_, index) => {
    const [name, version] = CLIENTS[index % 2]!
    return {
      id: first + index,
      server,
      name: long && index === 0 ? LONG_CLIENT : name,
      version: long && index === 0 ? null : version,
      since: time(40 + index * 3),
      calls: index ? 3 + index : 11
    }
  })
}

/** Das Bild bei laufendem Endpunkt; `load` mit zwölf Clients und 200 Aufrufen je Server. */
export function monitorOf(running: boolean, load: boolean, long: boolean): McpMonitorSnapshot {
  const count = load ? 12 : 2
  const activity = (id: SharedServer, callCount: number) => ({
    mounted: running,
    tools: [...TOOLS[id]],
    callCount: running ? callCount : 0,
    calls: running ? calls(id, Math.min(callCount, 200)) : []
  })
  return {
    clients: running ? [...clients('extensions', count, 1, long), ...clients('inbox', load ? count : 1, 100, false)] : [],
    servers: { extensions: activity('extensions', load ? 4000 : 14), inbox: activity('inbox', load ? 200 : 3) }
  }
}

// Die Projektdatei. Vorhanden mit einem fremden Server des Teams; der eigene Eintrag genau wie in Ticket 08.

const entry = (server: SharedServer): object => ({
  type: 'http',
  url: `http://127.0.0.1:\${MINIMAP_MCP_PORT:-${DEFAULT_PORT}}/mcp/${server}`,
  headers: { Authorization: 'Bearer ${MINIMAP_MCP_TOKEN}', 'X-Minimap-Folder': '${PWD}' }
})

/** Der von Hand geänderte Eintrag (*abweichend*): anderer Port, ohne Ordner-Header. */
const modifiedEntry = {
  type: 'http',
  url: 'http://127.0.0.1:48000/mcp/extensions',
  headers: { Authorization: 'Bearer ${MINIMAP_MCP_TOKEN}' }
}

const foreign = { github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' } }

function fileText(state: ProjectEntries, team = true): string {
  const own: Record<string, object> = {}
  for (const server of SHARED_SERVERS) {
    if (state[server] === 'configured') own[`minimap-${server}`] = entry(server)
    if (state[server] === 'modified') own[`minimap-${server}`] = modifiedEntry
  }
  return `${JSON.stringify({ mcpServers: { ...(team && foreign), ...own } }, null, 2)}\n`
}

/** Nach „Einrichten“: alle eigenen eingerichtet. Nach „Entfernen“: keiner mehr. */
export const allAs = (state: EntryState): ProjectEntries => ({ extensions: state, inbox: state })

/**
 * Der Stand von `.mcp.json` in der Form des Vertrags (`mcp-project.status`), mit den Diffs wie im Hauptprozess
 * (`lineDiff` aus `src/shared`): Einrichten zu allen eingerichtet, Entfernen zu keinem. Fehlt die Datei, ist jede Zeile
 * neu.
 */
export function projectStatus(file: ProjectFile): ProjectFileStatus {
  const before = file.exists ? fileText(file.entries) : ''
  const states = Object.values(file.entries)
  return {
    file: '.mcp.json',
    state: 'ready',
    exists: file.exists,
    version: file.exists ? `v${before.length}` : null,
    entries: file.entries,
    setUp: states.every((state) => state === 'configured') ? null : lineDiff(before, fileText(allAs('configured'), file.exists)),
    remove: file.exists && states.some((state) => state !== 'missing') ? lineDiff(before, fileText(allAs('missing'))) : null
  }
}
