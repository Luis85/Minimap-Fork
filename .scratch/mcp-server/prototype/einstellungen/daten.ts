/**
 * Die erfundenen Daten des Clickdummys mcp-server/02: das Bild der Überwachung in der Form des Vertrags (seit 07 zeigt
 * die echte Gruppe es über den falschen Transport, siehe `endpunkt.ts`), die Projektdatei `.mcp.json` mit ihren
 * Einträgen und der Diff vor dem Schreiben (Ticket 08). Was die App schreiben würde, steht im Protokoll des Panels.
 */
import type { McpServerName } from '@src/shared/mcp/endpoint'
import type { McpCallEntry, McpClientEntry, McpMonitorSnapshot } from '@src/shared/mcp/monitor'
import type { DiffView } from '@src/shared/git/diff-lines'

/** Die Server, die nach außen gehen und einen Projekteintrag haben (Q2, Q13). */
export type SharedServer = McpServerName
export const SHARED_SERVERS: readonly SharedServer[] = ['extensions', 'inbox']

export type EntryState = 'missing' | 'configured' | 'modified'

export interface ProjectFile {
  name: '.mcp.json'
  exists: boolean
  entries: Record<SharedServer, EntryState>
}

export const DEFAULT_PORT = 47615
/** In der Form des echten Tokens (`mm_` und 43 Zeichen base64url). */
export const TOKEN = 'mm_7Qf2xK9vR4tLp8WbN3cZ6hJdQe1Ys5Ua0Ig7Ko2Mn4Pr6T'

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

const entry = (server: SharedServer, port = `\${MINIMAP_MCP_PORT:-${DEFAULT_PORT}}`): object => ({
  type: 'http',
  url: `http://127.0.0.1:${port}/mcp/${server}`,
  headers: { Authorization: 'Bearer ${MINIMAP_MCP_TOKEN}', 'X-Minimap-Folder': '${PWD}' }
})

/** Der von Hand geänderte Eintrag (*abweichend*): anderer Port, ohne Ordner-Header. */
const modifiedEntry = {
  type: 'http',
  url: 'http://127.0.0.1:48000/mcp/extensions',
  headers: { Authorization: 'Bearer ${MINIMAP_MCP_TOKEN}' }
}

const foreign = { github: { type: 'http', url: 'https://api.githubcopilot.com/mcp/' } }

function fileText(state: Record<SharedServer, EntryState>, team = true): string {
  const own: Record<string, object> = {}
  for (const server of SHARED_SERVERS) {
    if (state[server] === 'configured') own[`minimap-${server}`] = entry(server)
    if (state[server] === 'modified') own[`minimap-${server}`] = modifiedEntry
  }
  return `${JSON.stringify({ mcpServers: { ...(team && foreign), ...own } }, null, 2)}\n`
}

/** Nach „Einrichten“: alle eigenen eingerichtet. Nach „Entfernen“: keiner mehr. */
export const allAs = (state: EntryState): Record<SharedServer, EntryState> => ({ extensions: state, inbox: state })

type Line = DiffView['hunks'][number]['lines'][number]

/** Zeilen-Diff über die längste gemeinsame Folge; die Dateien sind kurz. */
function lineDiff(before: string[], after: string[]): Line[] {
  const rows = before.length
  const cols = after.length
  const lcs = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1).fill(0))
  for (let i = rows - 1; i >= 0; i--)
    for (let j = cols - 1; j >= 0; j--)
      lcs[i]![j] = before[i] === after[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!)
  const lines: Line[] = []
  let [i, j] = [0, 0]
  while (i < rows || j < cols) {
    if (i < rows && j < cols && before[i] === after[j]) {
      lines.push({ kind: 'context', old: i + 1, new: j + 1, text: before[i]! })
      i++
      j++
    } else if (j < cols && (i === rows || lcs[i]![j + 1]! >= lcs[i + 1]![j]!)) {
      lines.push({ kind: 'added', old: null, new: j + 1, text: after[j++]! })
    } else {
      lines.push({ kind: 'removed', old: i + 1, new: null, text: before[i++]! })
    }
  }
  return lines
}

const split = (text: string): string[] => (text ? text.replace(/\n$/, '').split('\n') : [])

/** Der Diff von `.mcp.json` vom heutigen Stand zum Ziel; fehlt die Datei, ist jede Zeile neu. */
export function fileDiff(file: ProjectFile, target: Record<SharedServer, EntryState>): DiffView {
  const before = file.exists ? split(fileText(file.entries)) : []
  const after = split(fileText(target, file.exists))
  return { binary: false, hunks: [{ header: '', lines: lineDiff(before, after) }] }
}
