/**
 * Der volle Modellkontext je Gespräch (G10): `ollama/<threadId>.json` unter den App-Daten, mit allen Nachrichten,
 * Werkzeugaufrufen und ungekürzten Ergebnissen. Ollama hält keine Gespräche; der Speicher der Ansicht
 * (`native-sessions.json`) hält nur, was die Oberfläche zeigt. Gelesen mit Valibot, geschrieben über eine
 * temporäre Datei und Umbenennen, nie halb. Das Modell ist je Gespräch fest (G22).
 */
import { randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as v from 'valibot'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { OllamaMessage } from '../../ports/ollama-api'

const VERSION = 1
const text = v.pipe(v.string(), v.maxLength(16 * 1024 * 1024))
const name = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))
const message = v.object({
  role: v.picklist(['user', 'assistant', 'tool']),
  content: text,
  thinking: v.optional(text),
  toolCalls: v.optional(v.array(v.object({ id: name, name, arguments: v.record(v.string(), v.unknown()) }))),
  toolCallId: v.optional(name),
  toolName: v.optional(name)
})
const stored = v.object({
  version: v.literal(VERSION),
  model: v.nullable(name),
  messages: v.array(message),
  // Ältere Dateien haben keinen; dann fehlt er bis zum nächsten Lauf (G36).
  system: v.optional(text)
})

/**
 * Was eine Datei hält. `model` ist bis zum ersten Lauf leer. Der Systemprompt ist keine Nachricht (G17); `system`
 * hält den des letzten Laufs nur für die Session-Details nach einem Neustart (G36), jeder Lauf baut ihn neu.
 */
export interface OllamaContext {
  model: string | null
  messages: OllamaMessage[]
  system?: string
}

type ContextRead = { value: OllamaContext } | { reason: 'missing' | 'corrupt' | 'storage' }

// Kennungen vergibt der Adapter selbst; trotzdem nie ein Pfad aus fremden Zeichen.
const safeThread = v.pipe(v.string(), v.regex(/^[A-Za-z0-9-]{1,100}$/))

export function contextStore(folder: string) {
  const fileOf = (thread: string) => (v.is(safeThread, thread) ? join(folder, `${thread}.json`) : undefined)

  async function read(thread: string): Promise<ContextRead> {
    const file = fileOf(thread)
    if (!file) return { reason: 'corrupt' }
    let raw: string
    try {
      raw = await readFile(file, 'utf8')
    } catch (error) {
      const code = error instanceof Error && 'code' in error ? error.code : undefined
      return { reason: code === 'ENOENT' ? 'missing' : 'storage' }
    }
    const parsed = v.safeParse(stored, parsedJson(raw))
    if (!parsed.success) return { reason: 'corrupt' }
    const { model, messages, system } = parsed.output
    return { value: { model, messages, ...(system !== undefined && { system }) } }
  }

  async function write(thread: string, context: OllamaContext): Promise<boolean> {
    const file = fileOf(thread)
    if (!file) return false
    const temporary = `${file}.${randomUUID()}.tmp`
    try {
      await mkdir(folder, { recursive: true, mode: 0o700 })
      await writeFile(temporary, JSON.stringify({ version: VERSION, ...context }), { mode: 0o600 })
      await rename(temporary, file)
      return true
    } catch {
      await rm(temporary, { force: true }).catch(() => undefined)
      return false
    }
  }

  async function remove(thread: string): Promise<void> {
    const file = fileOf(thread)
    if (file) await rm(file, { force: true }).catch(() => undefined)
  }

  return { read, write, remove }
}

export type ContextStore = ReturnType<typeof contextStore>

/** So lange bleibt der Verlauf eines Agenten-Turns liegen; danach baut die Inbox die Session bei Bedarf neu auf. */
const TURN_KEEP_MS = 30 * 24 * 60 * 60 * 1000

/** Der Speicher der Agenten-Turns (agent-inbox/61): wie der des Chats, räumt aber beim ersten Schreiben Altes weg. */
export function turnStore(folder: string, now: () => number = Date.now): ContextStore {
  const store = contextStore(folder)
  let tidied: Promise<void> | undefined

  async function tidy(): Promise<void> {
    const names = await readdir(folder).catch(() => [])
    for (const name of names) {
      const file = join(folder, name)
      const info = await stat(file).catch(() => undefined)
      if (info?.isFile() && now() - info.mtimeMs > TURN_KEEP_MS) await rm(file, { force: true }).catch(() => undefined)
    }
  }

  return {
    ...store,
    async write(thread, context) {
      await (tidied ??= tidy())
      return store.write(thread, context)
    }
  }
}
