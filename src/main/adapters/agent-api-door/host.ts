/**
 * Adapter „Lokale Tür“, Seite der App (agenten-zugriff/16, Nachtrag zu ADR 0024): lauscht mit `node:net` und
 * schreibt die Adresse in die Datei der Tür unter den Nutzerdaten.
 *
 * - **Windows:** eine benannte Pipe `\\.\pipe\minimap-agent-api-<uuid>`, je Start ein neuer zufälliger Name. Node
 *   setzt keine eigene Zugriffsliste; es gilt die Vorgabe von Windows (voller Zugriff für den eigenen Nutzer, System
 *   und Administratoren, für andere nur Lesen, also keine Anfrage). libuv legt die erste Instanz mit
 *   `FILE_FLAG_FIRST_PIPE_INSTANCE` an; den zufälligen Namen kennt nur, wer die Datei der Tür lesen kann, und die
 *   liegt in `%APPDATA%`, das nur dem Nutzer gehört.
 * - **macOS, Linux:** ein Socket 0600 in einem neuen Ordner 0700 unter dem Temp-Ordner (kurzer Pfad, Grenze etwa
 *   104 Zeichen), wie die Pipe des Studios.
 *
 * Wer etwas darf, sagen die Tokens in der Anfrage, nicht die Tür (`src/main/agent-api/door.ts`).
 */
import { randomUUID } from 'node:crypto'
import { readFileSync, rmSync } from 'node:fs'
import { chmod, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { createServer, type Server, type Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { AGENT_DOOR_MAX_LINE } from '../../../shared/agent-api/door-frames'
import type { AgentDoorAnswer, AgentDoorHost, AgentDoorListener } from '../../ports/agent-api-door'
import type { PlatformId } from '../../ports/host-platform'

interface AgentDoorHostOptions {
  /** Die Datei der Tür (`userData/agent-api/door.json`). */
  file: string
  system: PlatformId
}

/** Liest Zeilen einer Verbindung, gibt sie nacheinander an `answer` und schreibt jede Antwort als Zeile zurück. */
function serve(socket: Socket, answer: AgentDoorAnswer): void {
  let buffer = ''
  let queue = Promise.resolve()
  socket.setEncoding('utf8')
  socket.on('error', () => {})
  socket.on('data', (chunk: string) => {
    buffer += chunk
    if (buffer.length > AGENT_DOOR_MAX_LINE) {
      socket.destroy()
      return
    }
    for (let at = buffer.indexOf('\n'); at >= 0; at = buffer.indexOf('\n')) {
      const line = buffer.slice(0, at)
      buffer = buffer.slice(at + 1)
      queue = queue
        .then(() => answer(parsed(line)))
        .then((reply) => {
          if (!socket.destroyed) socket.write(`${JSON.stringify(reply)}\n`)
        })
        .catch(() => {
          socket.destroy()
        })
    }
  })
}

function parsed(line: string): unknown {
  try {
    return JSON.parse(line) as unknown
  } catch {
    return undefined
  }
}

async function listenOn(server: Server, address: string): Promise<boolean> {
  return new Promise((done) => {
    server.once('error', () => done(false))
    server.listen(address, () => done(true))
  })
}

/** Windows weist `rename` ab (EPERM, EBUSY), solange ein anderer die Datei gerade liest; dann kurz erneut. */
async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await rename(from, to)
      return
    } catch (error) {
      if (attempt >= 5) throw error
      await new Promise((resolve) => setTimeout(resolve, 20 * attempt))
    }
  }
}

/** Schreibt die Datei der Tür neu, über eine Zwischendatei; Ordner 0700, Datei 0600. */
async function writeDoorFile(file: string, address: string): Promise<boolean> {
  try {
    await mkdir(dirname(file), { recursive: true, mode: 0o700 })
    const partial = `${file}.part`
    await writeFile(partial, JSON.stringify({ address }), { mode: 0o600 })
    await chmod(partial, 0o600)
    await renameWithRetry(partial, file)
    return true
  } catch {
    return false
  }
}

/**
 * Löscht die Datei nur, wenn sie noch diese Tür nennt (ein späterer Start hat sie vielleicht neu geschrieben).
 * Synchron: Beim Beenden endet der Prozess gleich danach.
 */
function removeDoorFile(file: string, address: string): void {
  try {
    if (readFileSync(file, 'utf8') === JSON.stringify({ address })) rmSync(file, { force: true })
  } catch {
    // Keine Datei, oder sie ist schon weg.
  }
}

export function agentDoorHost({ file, system }: AgentDoorHostOptions): AgentDoorHost {
  return {
    async open(answer): Promise<AgentDoorListener | { reason: 'failed' }> {
      const sockets = new Set<Socket>()
      const server = createServer((socket) => {
        sockets.add(socket)
        socket.on('close', () => sockets.delete(socket))
        serve(socket, answer)
      })
      const windows = system === 'win32'
      const own = windows ? undefined : await mkdtemp(join(tmpdir(), 'minimap-door-')).catch(() => undefined)
      if (!windows && !own) return { reason: 'failed' }
      const address = own ? join(own, 'door.sock') : `\\\\.\\pipe\\minimap-agent-api-${randomUUID()}`
      const close = () => {
        for (const socket of sockets) socket.destroy()
        server.close()
        if (own) void rm(own, { recursive: true, force: true }).catch(() => undefined)
      }
      if (!(await listenOn(server, address))) {
        close()
        return { reason: 'failed' }
      }
      if (own) await chmod(address, 0o600).catch(() => undefined)
      if (!(await writeDoorFile(file, address))) {
        close()
        return { reason: 'failed' }
      }
      return {
        address,
        dispose() {
          close()
          removeDoorFile(file, address)
        }
      }
    }
  }
}
