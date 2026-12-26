/**
 * Adapter „Lokale Tür“, Seite der CLI (agenten-zugriff/16): findet die Adresse der Tür, schickt eine Zeile und liest
 * eine Antwort. Ohne Datei, ohne Adresse oder ohne Gegenstelle antwortet er sofort `app-not-running`; er startet
 * die App nie.
 *
 * Die Adresse kommt aus `MINIMAP_AGENT_DOOR`, wenn gesetzt, sonst aus der Datei der Tür in den Nutzerdaten der App
 * (`<Profil>/Minimap/agent-api/door.json`, dieselben Ordner wie bei Electron und beim Programm `inbox`).
 *
 * Jede Frage hat ihre eigene Verbindung; ein Abbruch schließt sie, und die App bricht den Aufruf ab (agenten-zugriff/30).
 * Das geht auch gegen eine ältere App, die `id` und `cancel` nicht kennt.
 *
 * Ein Strom (`subscribe`, agenten-zugriff/38) liest Zeile für Zeile, und die nächste erst, wenn der Aufrufer sie holt: So
 * reicht sein Tempo bis in die App.
 */
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { connect, type Socket } from 'node:net'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import * as v from 'valibot'
import { doorAnswerWithin } from '../../../shared/agent-api/door-connection'
import { AGENT_DOOR_FILE, AGENT_DOOR_MAX_LINE, doorStreamGoesOn } from '../../../shared/agent-api/door-frames'
import type { AgentDoorClient, AgentDoorStreamed, AgentDoorStreams } from '../../ports/agent-api-door'
import type { PlatformId } from '../../ports/host-platform'

const doorFileSchema = v.object({
  address: v.pipe(v.string(), v.nonEmpty(), v.maxLength(1024)),
  /** Steht nur da, wenn der Kern kein Fenster öffnen kann. */
  windows: v.optional(v.literal('none'))
})

/** Der Ordner der Profile, unter dem Electron `userData` anlegt; `undefined`, wenn er nicht bestimmbar ist. */
function profileFolder(system: PlatformId, env: Readonly<Record<string, string | undefined>>): string | undefined {
  const absolute = (path: string | undefined) => (path && isAbsolute(path) ? path : undefined)
  if (system === 'win32') return absolute(env['APPDATA'])
  if (system === 'darwin') return join(homedir(), 'Library', 'Application Support')
  // XDG: Ein relativer Pfad zählt nicht.
  return absolute(env['XDG_CONFIG_HOME']) ?? join(homedir(), '.config')
}

/** Die Datei der Tür der ausgelieferten App. */
export function defaultDoorFile(system: PlatformId, env: Readonly<Record<string, string | undefined>>) {
  const base = profileFolder(system, env)
  return base === undefined ? undefined : join(base, 'Minimap', ...AGENT_DOOR_FILE)
}

function doorFileOf(text: string): v.InferOutput<typeof doorFileSchema> | undefined {
  try {
    const read = v.safeParse(doorFileSchema, JSON.parse(text))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}

/** Die Adresse aus der Datei der Tür, oder `undefined`. */
export async function doorAddressOf(file: string): Promise<string | undefined> {
  const text = await readFile(file, 'utf8').catch(() => undefined)
  return text === undefined ? undefined : doorFileOf(text)?.address
}

/**
 * Kann der Kern hinter dieser Datei Fenster öffnen? `undefined`: Seine Tür ist noch zu, denn es gibt keine lesbare Datei,
 * oder sie blieb nach einem Absturz liegen (`lives` sagt, ob an der Adresse jemand lauscht). Synchron, für einen zweiten
 * Start der App, bevor Electron die Anzeige öffnet (`second-start.ts`).
 */
export function coreWindows(file: string, lives: (address: string) => boolean): 'any' | 'none' | undefined {
  try {
    const read = doorFileOf(readFileSync(file, 'utf8'))
    return read && lives(read.address) ? (read.windows ?? 'any') : undefined
  } catch {
    return undefined
  }
}

interface AgentDoorClientOptions {
  /** Die Adresse selbst (`MINIMAP_AGENT_DOOR`), oder die Datei, aus der sie kommt. */
  address?: string | undefined
  file?: string | undefined
  /** Die Frist über die längste Wartezeit der Operation hinaus. */
  answerWithinMs?: number
}

type Asked = { reply: unknown } | { reason: 'app-not-running' | 'no-answer' }

/** Eine Zeile hin, eine zurück. Ein Fehler vor der Verbindung heißt: keine App. */
function exchange(address: string, frame: object, within: number, signal?: AbortSignal): Promise<Asked> {
  return new Promise((done) => {
    let buffer = ''
    let connected = false
    const socket = connect(address)
    const finish = (asked: Asked) => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', given)
      socket.destroy()
      done(asked)
    }
    const given = () => finish({ reason: 'no-answer' })
    signal?.addEventListener('abort', given, { once: true })
    const timer = setTimeout(() => finish({ reason: connected ? 'no-answer' : 'app-not-running' }), within)
    socket.setEncoding('utf8')
    socket.on('error', () => finish({ reason: connected ? 'no-answer' : 'app-not-running' }))
    socket.on('close', () => finish({ reason: connected ? 'no-answer' : 'app-not-running' }))
    socket.on('connect', () => {
      connected = true
      socket.write(`${JSON.stringify(frame)}\n`)
    })
    socket.on('data', (chunk: string) => {
      buffer += chunk
      const at = buffer.indexOf('\n')
      if (at >= 0) finish({ reply: parsed(buffer.slice(0, at)) })
      else if (buffer.length > AGENT_DOOR_MAX_LINE) finish({ reason: 'no-answer' })
    })
  })
}

/** Die Zeilen eines Stroms bis zu seiner letzten; fällt die Verbindung vorher weg, zuletzt der Grund. */
async function* streamed(
  address: string,
  frame: object,
  within: number,
  signal: AbortSignal | undefined
): AsyncGenerator<AgentDoorStreamed> {
  const socket = connect(address)
  let connected = false
  const leave = () => void socket.destroy()
  // Die Frist gilt nur bis zur ersten Zeile: Danach kann ein Strom beliebig lange still sein.
  const timer = setTimeout(leave, within)
  signal?.addEventListener('abort', leave, { once: true })
  socket.on('error', () => {})
  socket.setEncoding('utf8')
  socket.on('connect', () => {
    connected = true
    socket.write(`${JSON.stringify({ ...frame, id: 1 })}\n`)
  })
  try {
    for await (const line of linesOf(socket)) {
      if (signal?.aborted) return
      clearTimeout(timer)
      const reply = parsed(line)
      yield { reply }
      if (!doorStreamGoesOn(reply)) return
    }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', leave)
    socket.destroy()
  }
  if (!signal?.aborted) yield { reason: connected ? 'no-answer' : 'app-not-running' }
}

/** Die Zeilen eines Sockets, bis er endet oder eine zu lang wird. Solange niemand die nächste holt, ruht er. */
async function* linesOf(socket: Socket): AsyncGenerator<string> {
  let buffer = ''
  try {
    for await (const chunk of socket as AsyncIterable<string>) {
      buffer += chunk
      for (let at = buffer.indexOf('\n'); at >= 0; at = buffer.indexOf('\n')) {
        const line = buffer.slice(0, at)
        buffer = buffer.slice(at + 1)
        yield line
      }
      if (buffer.length > AGENT_DOOR_MAX_LINE) return
    }
  } catch {
    // Der Socket brach ab: Was noch keine ganze Zeile war, zählt nicht.
  }
}

function parsed(line: string): unknown {
  try {
    return JSON.parse(line) as unknown
  } catch {
    return undefined
  }
}

export function agentDoorClient(options: AgentDoorClientOptions): AgentDoorClient & AgentDoorStreams {
  const addressNow = async () =>
    options.address || (options.file === undefined ? undefined : await doorAddressOf(options.file))
  return {
    async ask(frame, { signal, longestWaitMs } = {}) {
      const address = await addressNow()
      if (!address) return { reason: 'app-not-running' }
      if (signal?.aborted) return { reason: 'no-answer' }
      return exchange(address, frame, doorAnswerWithin(longestWaitMs, options.answerWithinMs), signal)
    },
    async *subscribe(frame, { signal } = {}) {
      const address = await addressNow()
      if (signal?.aborted) return
      if (address) yield* streamed(address, frame, doorAnswerWithin(0, options.answerWithinMs), signal)
      else yield { reason: 'app-not-running' }
    }
  }
}
