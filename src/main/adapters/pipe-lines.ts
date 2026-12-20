/**
 * Zeilen über eine lokale Pipe mit `node:net`, gemeinsam für die Pipe des Studios (`studio-tool/host.ts`) und die
 * lokale Tür der Agenten-API (`agent-api-door/host.ts`). Je Zeile eine JSON-Nachricht, je Antwort eine Zeile zurück,
 * in der Reihenfolge der Anfragen.
 *
 * - **Windows:** eine benannte Pipe `\\.\pipe\<name>-<uuid>`, je Öffnen ein neuer zufälliger Name. Es gilt die
 *   Zugriffsliste, die Windows vorgibt; libuv legt die erste Instanz mit `FILE_FLAG_FIRST_PIPE_INSTANCE` an.
 * - **macOS, Linux:** ein Socket 0600 in einem neuen Ordner 0700 unter dem Temp-Ordner (kurzer Pfad, Grenze etwa
 *   104 Zeichen).
 *
 * Wer was darf, sagt der Aufrufer, nicht die Pipe.
 */
import { randomUUID } from 'node:crypto'
import { chmod, mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server, type Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Die Gegenseite einer Verbindung: beantwortet jede Nachricht (`undefined`, wenn die Zeile kein JSON war). */
export interface PipeLinePeer {
  receive(message: unknown): unknown
  closed?(): void
}

interface PipeLineOptions {
  /** Das System (`HostPlatform.id`): benannte Pipe oder Socket. */
  system: string
  /** Anfang des Namens der Pipe unter Windows, etwa `minimap-studio`. */
  pipeName: string
  /** Anfang des Temp-Ordners unter macOS und Linux. */
  folderPrefix: string
  /** Der Name des Sockets in diesem Ordner. */
  socketName: string
  /** Länger darf eine Zeile nicht werden; sonst endet die Verbindung. */
  maxLine: number
  /** Je neue Verbindung eine Gegenseite. */
  accept(): PipeLinePeer
}

export interface PipeLineListening {
  address: string
  /** Trennt jede Verbindung, schließt die Pipe und löscht den eigenen Ordner. */
  close(): void
}

function parsed(line: string): unknown {
  try {
    return JSON.parse(line) as unknown
  } catch {
    return undefined
  }
}

/** Liest Zeilen einer Verbindung, gibt sie nacheinander an `peer` und schreibt jede Antwort als Zeile zurück. */
function serve(socket: Socket, peer: PipeLinePeer, maxLine: number): void {
  let buffer = ''
  let queue = Promise.resolve()
  socket.setEncoding('utf8')
  socket.on('error', () => {})
  socket.on('close', () => peer.closed?.())
  socket.on('data', (chunk: string) => {
    buffer += chunk
    if (buffer.length > maxLine) {
      socket.destroy()
      return
    }
    for (let at = buffer.indexOf('\n'); at >= 0; at = buffer.indexOf('\n')) {
      const message = parsed(buffer.slice(0, at))
      buffer = buffer.slice(at + 1)
      queue = queue
        .then(() => peer.receive(message))
        .then((reply) => {
          if (!socket.destroyed) socket.write(`${JSON.stringify(reply)}\n`)
        })
        .catch(() => {
          socket.destroy()
        })
    }
  })
}

async function listenOn(server: Server, address: string): Promise<boolean> {
  return new Promise((done) => {
    server.once('error', () => done(false))
    server.listen(address, () => done(true))
  })
}

/** Öffnet die Pipe; `undefined`, wenn weder Ordner noch Pipe entstehen. */
export async function listenForLines(options: PipeLineOptions): Promise<PipeLineListening | undefined> {
  const sockets = new Set<Socket>()
  const server = createServer((socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
    serve(socket, options.accept(), options.maxLine)
  })
  const windows = options.system === 'win32'
  const own = windows ? undefined : await mkdtemp(join(tmpdir(), `${options.folderPrefix}-`)).catch(() => undefined)
  if (!windows && !own) return undefined
  const address = own ? join(own, options.socketName) : `\\\\.\\pipe\\${options.pipeName}-${randomUUID()}`
  const close = () => {
    for (const socket of sockets) socket.destroy()
    server.close()
    if (own) void rm(own, { recursive: true, force: true }).catch(() => undefined)
  }
  if (!(await listenOn(server, address))) {
    close()
    return undefined
  }
  if (own) await chmod(address, 0o600).catch(() => undefined)
  return { address, close }
}
