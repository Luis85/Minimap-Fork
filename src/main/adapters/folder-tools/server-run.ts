/**
 * Der MCP-Prozess „folder“ (agent-inbox/17): Minimaps Ordnerwerkzeuge für einen Agenten-Turn, dessen Anbieter sein
 * eigenes Lesen und Schreiben nicht auf den Arbeitsordner begrenzen kann. Der Anbieter startet ihn je Turn; Ordner und
 * Schreibrecht setzt Minimap über die Umgebung, ebenso Minimaps Datenordner, der für jedes Werkzeug zu bleibt
 * (agenten-zugriff/65). Fehlt eine Angabe oder ist sie nicht lesbar, endet der Prozess vor der ersten Antwort, und der
 * Turn beginnt nicht.
 *
 * Eine Abweisung trägt ihren Grund auch in `structuredContent`: An `FORBIDDEN_REASONS` erkennt der Adapter des
 * Anbieters, dass der Turn etwas wollte, das er nicht darf. Ein Aufruf endet mit seiner Frist, mit der Absage des
 * Clients (`notifications/cancelled`) und mit dem Ende der Eingabe.
 */
import { realpath } from 'node:fs/promises'
import { isAbsolute } from 'node:path'
import * as v from 'valibot'
import { absolutePath, type AbsolutePath } from '../../../shared/brands'
import { toolReasonMessage, type ToolReason } from '../../../shared/local-agent/tools'
import {
  FOLDER_SERVER_DATA,
  FOLDER_SERVER_NAME,
  FOLDER_SERVER_SANDBOXES,
  FOLDER_SERVER_VARIABLE,
  FOLDER_SERVER_WRITES
} from '../../../shared/mcp/folder-server'
import { answerMcpLine } from '../../../shared/mcp/stdio-server'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { ToolContext, ToolListing, ToolRegistry, ToolResult } from '../../ports/local-tools'
import { serveMcpLines, type McpLineIo } from '../mcp-lines'

interface ServerIo extends McpLineIo {
  env: Readonly<Record<string, string | undefined>>
}

/** Datenordner und Sandbox-Ordner der laufenden App. */
export interface AppPlaces {
  folder: AbsolutePath
  sandboxes: AbsolutePath
}

/** Die Werkzeuge des Turns; `hooks` nur, wenn er schreiben darf: die Ordner aus `core.hooksPath`. */
export type FolderRegistry = (hooks: readonly string[] | undefined, places: AppPlaces) => ToolRegistry

/** So lange darf ein Aufruf dauern; unter der Frist von Codex (60 s), damit der Grund noch ankommt. */
const CALL_MS = 50_000

const hookList = v.array(v.string())
const requestId = v.union([v.string(), v.number()])
const callLine = v.object({ id: requestId, method: v.literal('tools/call') })
const cancelLine = v.object({
  method: v.literal('notifications/cancelled'),
  params: v.object({ requestId })
})

/** Der Grund eines Abbruchs, sobald er kommt; wer auf ein Werkzeug wartet, das ihn nicht beachtet, wartet nicht mit. */
function stopped(signal: AbortSignal): { reason: Promise<ToolResult>; dispose: () => void } {
  let settle = () => {}
  const reason = new Promise<ToolResult>((resolve) => {
    settle = () => {
      const late: unknown = signal.reason
      resolve({ reason: late instanceof DOMException && late.name === 'TimeoutError' ? 'timeout' : 'aborted' })
    }
  })
  if (signal.aborted) settle()
  signal.addEventListener('abort', settle, { once: true })
  return { reason, dispose: () => signal.removeEventListener('abort', settle) }
}

const answered = (result: ToolResult) => {
  if ('reason' in result) return { reason: result.reason, text: toolReasonMessage(result.reason) }
  return { ok: true, text: result.text, ...(result.images && { images: result.images }) } as const
}

const annotated = ({ name, description, inputSchema, writes }: ToolListing) => ({
  name,
  description,
  inputSchema,
  annotations: { readOnlyHint: !writes, openWorldHint: false, ...(writes && { destructiveHint: false }) }
})

/**
 * Die Ordner der App aus der Umgebung, für die Server „folder“ und „extensions“. Den Datenordner gibt es, sonst liefe die App nicht; der Ordner der Sandboxes
 * entsteht erst mit der ersten, darum reicht dort ein voller Pfad.
 */
export async function appPlacesOf(env: ServerIo['env']): Promise<AppPlaces | undefined> {
  const data = env[FOLDER_SERVER_DATA]
  const sandboxes = env[FOLDER_SERVER_SANDBOXES]
  if (!data || !isAbsolute(data) || !sandboxes || !isAbsolute(sandboxes)) return undefined
  const exists = await realpath(data).catch(() => undefined)
  return exists === undefined ? undefined : { folder: absolutePath(data), sandboxes: absolutePath(sandboxes) }
}

export async function runFolderToolsServer(io: ServerIo, registryOf: FolderRegistry, callMs = CALL_MS): Promise<void> {
  const named = io.env[FOLDER_SERVER_VARIABLE]
  const folder = named ? await realpath(named).then(absolutePath, () => undefined) : undefined
  const places = await appPlacesOf(io.env)
  if (named === undefined || folder === undefined || !places) return
  const hooks = v.safeParse(hookList, parsedJson(io.env[FOLDER_SERVER_WRITES] ?? ''))
  const registry = registryOf(hooks.success ? hooks.output : undefined, places)
  // Ein Werkzeug mit Freigabe gehört nicht in diesen Server: Hier fragt niemand.
  const listed = registry.list().filter(({ approval }) => approval === 'none')
  const place = { folder, alias: absolutePath(named) }
  const running = new Map<string | number, AbortController>()
  io.stdin.once('end', () => running.forEach((call) => call.abort()))
  io.stdin.once('close', () => running.forEach((call) => call.abort()))

  async function use(tool: string, input: unknown, context: ToolContext & { signal: AbortSignal }) {
    const refused = (reason: ToolReason) => ({ reason }) as const
    const done = registry
      .call(tool, input, context)
      .then((step): ToolResult => (step.kind === 'result' ? step.result : refused('denied')))
    // Ein begonnenes Schreiben endet noch: Der Client soll nicht hören, es sei abgebrochen, wenn die Datei da ist.
    if (listed.find(({ name }) => name === tool)?.writes) return done
    const end = stopped(context.signal)
    return Promise.race([done, end.reason]).finally(end.dispose)
  }

  await serveMcpLines(io, async (line) => {
    const message = parsedJson(line)
    if (v.is(cancelLine, message)) {
      running.get(message.params.requestId)?.abort()
      return undefined
    }
    const stop = new AbortController()
    const id = v.is(callLine, message) ? message.id : undefined
    if (id !== undefined) running.set(id, stop)
    const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(callMs)])
    try {
      return await answerMcpLine(line, {
        name: FOLDER_SERVER_NAME,
        tools: listed.map(annotated),
        call: async (tool, input) => answered(await use(tool, input, { ...place, signal }))
      })
    } finally {
      if (id !== undefined) running.delete(id)
    }
  })
}
