/**
 * Die erfundenen Daten des Clickdummys mcp-server/02: Endpunkt, Server mit Clients und Aufrufen, die Projektdatei
 * `.mcp.json` mit ihren Einträgen und der Diff vor dem Schreiben. Einen Vertrag dafür gibt es noch nicht (03, 06, 08);
 * darum kommen die Daten nicht über den falschen Transport, sondern direkt in den Entwurf. Was die App schreiben würde,
 * meldet der Entwurf an das Protokoll des Panels (Kanäle sind Vorschläge).
 */
import type { DiffView } from '@src/shared/git/diff-lines'

export type ServerId = 'extensions' | 'inbox' | 'studio'
/** Die Server, die nach außen gehen und einen Projekteintrag haben (Q2, Q13). */
export type SharedServer = Exclude<ServerId, 'studio'>
export const SHARED_SERVERS: readonly SharedServer[] = ['extensions', 'inbox']

export type CallResult = 'ok' | 'folder-not-open' | 'folder-missing' | 'server-disabled' | 'failed'
export type EntryState = 'missing' | 'configured' | 'modified'

export type Endpoint =
  | { kind: 'off' | 'starting' | 'stopped' }
  | { kind: 'running'; port: number }
  | { kind: 'port-in-use'; port: number }

export interface Client {
  name: string
  since: string
  calls: number
}

export interface Call {
  at: string
  tool: string
  ms: number
  result: CallResult
}

export interface Server {
  id: ServerId
  /** Pfad am Endpunkt; `studio` hat keinen (Q2). */
  path?: string
  enabled: boolean
  tools: readonly string[]
  clients: Client[]
  calls: Call[]
}

export interface ProjectFile {
  name: '.mcp.json'
  exists: boolean
  entries: Record<SharedServer, EntryState>
}

export const DEFAULT_PORT = 47615
export const TOKEN = 'mm_7Qf2xK9vR4tLp8WbN3cZ6hJd'

const TOOLS: Record<ServerId, readonly string[]> = {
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
  ],
  studio: ['report_result', 'check_types', 'check_lint', 'check_tests']
}

const CLIENT_NAMES = ['claude-code 2.4.1', 'codex-cli 0.48.0']
const LONG_CLIENT = 'claude-code 2.4.1 (Terminal im Ordner ~/code/nordlicht/packages/eine-sehr-lange-paketbezeichnung)'

const time = (minutes: number): string => {
  const total = 10 * 60 + 42 - minutes
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function calls(id: ServerId, count: number): Call[] {
  const tools = TOOLS[id]
  return Array.from({ length: count }, (_, index) => ({
    at: time(index),
    tool: tools[(index * 3) % tools.length]!,
    ms: 12 + ((index * 37) % 380),
    result: index === 2 ? 'folder-not-open' : index === 9 ? 'failed' : 'ok'
  }))
}

function clients(count: number, long: boolean): Client[] {
  return Array.from({ length: count }, (_, index) => ({
    name:
      long && index === 0
        ? LONG_CLIENT
        : count > 2
          ? `${CLIENT_NAMES[index % 2]} · ${index + 1}`
          : CLIENT_NAMES[index]!,
    since: time(40 + index * 3),
    calls: index ? 3 + index : 11
  }))
}

/** Die Server bei laufendem Endpunkt; `load` mit zwölf Clients und 200 Aufrufen je Server. */
export function servers(running: boolean, load: boolean, long: boolean): Server[] {
  const count = load ? 12 : 2
  const make = (id: SharedServer, callCount: number, clientCount: number): Server => ({
    id,
    path: `/mcp/${id}`,
    enabled: true,
    tools: TOOLS[id],
    clients: running ? clients(clientCount, long) : [],
    calls: running ? calls(id, callCount) : []
  })
  return [
    make('extensions', load ? 200 : 14, count),
    make('inbox', load ? 200 : 3, load ? count : 1),
    { id: 'studio', enabled: true, tools: TOOLS.studio, clients: [], calls: [] }
  ]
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
