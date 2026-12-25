/**
 * Die Werkzeuge der MCP-Server und der Schleife lokaler Modelle in den Welten der Probe (agenten-zugriff/65), je mit
 * ihrer Angabe. Die Namen liest der Regeltest aus den Werkzeuglisten.
 */
import { join } from 'node:path'
import { extensionToolsInProcess } from '../../src/main/adapters/extension-tools/in-process'
import { ripgrepFolderSearch } from '../../src/main/adapters/ripgrep/folder-search'
import { ripgrepTextSearch } from '../../src/main/adapters/ripgrep/text-search'
import { createToolRegistry, folderTools, folderWriteTools, ownTools } from '../../src/main/local-agent'
import type { ToolRegistry } from '../../src/main/ports/local-tools'
import type { ExtensionToolName } from '../../src/shared/extension-tools/tools'
import { SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from '../files/data-folder-world'
import type { ProbeEntry } from './data-folder-probe'
import { succeeded } from './data-folder-operations'

export type ToolRow =
  | { files: 'none'; input: unknown }
  | { files: 'rule'; probe: ProbeEntry }
  /** Läuft in einem eigenen Test, der jedes Werkzeug des Servers ruft. */
  | { files: 'none' | 'rule'; test: string }
  /** Eingeordnet, aber nicht ausgeführt: Der Test nennt sie in seiner Liste der Lücken. */
  | { files: 'none' | 'rule'; open: string }

const FILE = `ordner/${SECRET_NAME}.md`

/** Ruft ein Werkzeug und führt eine Freigabe gleich aus, wie nach dem Klick. */
async function used(registry: ToolRegistry, { environment }: DataFolderWorld, name: string, input: unknown) {
  const step = await registry.call(name, input, { folder: environment })
  return step.kind === 'result' ? step.result : [step.preview, await step.apply()]
}

type InputOf = (world: DataFolderWorld) => unknown
const atFile: InputOf = ({ entry }) => ({ path: entry(FILE) })
const inputs: Readonly<Record<string, InputOf>> = {
  read_file: atFile,
  view_image: atFile,
  list_dir: ({ entry }) => ({ path: entry('ordner') }),
  find_files: () => ({ pattern: `**/${SECRET_NAME}*` }),
  grep: () => ({ pattern: SECRET_TEXT }),
  search: () => ({ pattern: SECRET_TEXT }),
  edit_file: ({ entry }) => ({ path: entry(FILE), old: SECRET_TEXT, new: 'anders' }),
  write_file: ({ entry }) => ({ path: entry('ordner/neu.md'), content: 'neu' })
}

const toolRows = (registryOf: (world: DataFolderWorld) => ToolRegistry, names: readonly string[]) =>
  Object.fromEntries(
    names.map((name): [string, ToolRow] => [
      name,
      {
        files: 'rule',
        probe: {
          // Mit dem Kopf eines GIF, damit `view_image` ein Bild erkennt; für die übrigen ist es Text.
          stored: { [FILE]: `GIF89a ${SECRET_TEXT}` },
          callers: ['recipient'],
          call: (world) => used(registryOf(world), world, name, inputs[name]!(world))
        }
      }
    ])
  )

/** Die Werkzeuge des Servers „folder“ (Codex), im Prozess auch für Turns der eigenen Schleife. */
export const folderRegistry = ({ files }: Pick<DataFolderWorld, 'files'>): ToolRegistry =>
  createToolRegistry([...folderTools({ files, search: ripgrepFolderSearch }), ...folderWriteTools(files)])
export const FOLDER_ROWS = toolRows(folderRegistry, [
  'read_file',
  'list_dir',
  'find_files',
  'grep',
  'view_image',
  'edit_file',
  'write_file'
])

/** Die eigenen Werkzeuge im Chat lokaler Modelle. */
export const ownRegistry = ({ files }: Pick<DataFolderWorld, 'files'>): ToolRegistry =>
  createToolRegistry(ownTools({ files, search: ripgrepTextSearch }))
export const OWN_ROWS = toolRows(ownRegistry, ['read_file', 'list_dir', 'search', 'edit_file', 'write_file'])

const EXTENSION = '.minimap/extensions/meine'
/** Die Werkzeuge „extensions“ für die Erweiterung der Umgebung; `ask` antwortet für die laufende App. */
export const extensionCalls = ({ environment, rule }: DataFolderWorld, entry: string) =>
  extensionToolsInProcess({
    template: join(process.cwd(), 'packages', 'extension-api', 'template'),
    environments: () => [environment],
    platform: process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'posix',
    dataFolder: rule,
    target: () => ({ folder: join(environment, entry), ask: async () => ({ ok: true, result: {} }) })
  })

/** Ein Werkzeug, das im Ordner der Erweiterung liest oder schreibt; er liegt hier hinter einem Verweis oder darin. */
const inExtension = (name: ExtensionToolName, input: unknown = {}): ToolRow => ({
  files: 'rule',
  probe: {
    stored: { [`${EXTENSION}/README.md`]: SECRET_TEXT },
    callers: ['extension-tools'],
    situations: ['inside', 'link'],
    async call(world) {
      const answer = await extensionCalls(world, EXTENSION).call(world.environment, name, input)
      // `not-found` und Ähnliches sagt der Ordner selbst: Er war zu erreichen.
      const refused = 'reason' in answer && ['outside', 'not-granted', 'failed'].includes(answer.reason)
      return [answer, refused ? '' : succeeded({})]
    }
  }
})

export const EXTENSION_ROWS: Readonly<Record<ExtensionToolName, ToolRow>> = {
  scaffold_extension: inExtension('scaffold_extension'),
  validate_manifest: inExtension('validate_manifest'),
  build_extension: inExtension('build_extension'),
  reload_extension: inExtension('reload_extension'),
  extension_status: inExtension('extension_status'),
  describe_api: inExtension('describe_api'),
  list_events: inExtension('list_events'),
  events_since: inExtension('events_since')
}

export const MAIL_ROWS: Readonly<Record<string, ToolRow>> = {
  minimap_sessions: { files: 'none', input: {} },
  minimap_status: { files: 'none', input: { id: '11111111-1111-4111-8111-111111111111' } },
  minimap_send: { files: 'none', input: { text: 'Hallo', targets: [{ kind: 'new', name: 'Neu' }] } }
}

/** Der Server „inbox“: Sein Koordinator bekommt nur Dateien mit der Regel (`forAgents` in der Erweiterung, `inbox-stdio`). */
export const INBOX_ROWS: Readonly<Record<string, ToolRow>> = Object.fromEntries(
  [
    'get_inbox_info',
    'register_agent',
    'list_agents',
    'list_threads',
    'read_thread',
    'list_messages',
    'send_message',
    'reply',
    'delegate',
    'ask_human',
    'claim_delivery',
    'acknowledge',
    'wait_for_reply',
    'delivery_status'
  ].map((name) => [name, { files: 'rule', test: 'tests/unit/main/agent-inbox/data-folder.platform.test.ts' }])
)

/** Der Server „minimap-work-contexts“ liest den Bestand der Arbeitsstände in SQLite, keine Datei der Umgebung. */
export const WORK_CONTEXT_ROWS: Readonly<Record<string, ToolRow>> = Object.fromEntries(
  [
    'list_work_contexts',
    'read_work_context',
    'load_work_context',
    'suggest_work_context_change',
    'report_work_context_progress',
    'work_context_history'
  ].map((name) => [name, { files: 'none', test: 'tests/unit/main/work-contexts/mcp-data-folder.test.ts' }])
)

const tab = 'steuert den Prüftab über den Gast-Host'
/** Der Server „studio“ ohne die öffentlichen ECS-Werkzeuge, die gleich hier laufen. */
export const STUDIO_ROWS: Readonly<Record<string, ToolRow>> = {
  report_result: { files: 'rule', test: 'tests/unit/main/studio/tool-data-folder.platform.test.ts' },
  open_dev_browser: { files: 'none', open: 'öffnet eine Seite des Dev-Servers' },
  dev_status: { files: 'none', open: 'nennt den Stand des Dev-Browsers' },
  dev_close: { files: 'none', open: 'schließt den Dev-Browser' },
  dev_feedback: { files: 'rule', open: 'liest Rückmeldungen unter `.minimap/studio`' },
  ecs_list: { files: 'none', input: {} },
  ecs_inspect: { files: 'none', input: {} },
  ecs_draft: { files: 'none', input: { expectedRevision: 0, gap: 20 } },
  ecs_simulate: { files: 'none', input: { top: 95, second: 64, keyed: true } },
  ecs_explain: { files: 'none', input: { top: 95, second: 64, keyed: true } },
  ecs_replay: { files: 'none', input: undefined }
}
export const CHECK_TAB_ROW = { files: 'none', open: tab } as const satisfies ToolRow
