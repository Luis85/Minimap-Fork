/**
 * Die Verbindung eines MCP-Prozesses zur Pipe seines Gateways: je Anfrage eine Zeile mit
 * fortlaufender ID, die Antwort zur ID; bricht die Verbindung ab, bekommen offene und spätere
 * Anfragen `gone`. Gemeinsam für das Studio-Werkzeug (design-studio/24) und den MCP-Zugang der
 * Arbeitsstände (M15, Ticket 69). Nur Node, kein Electron.
 */
import { connect, type Socket } from 'node:net'

export type PipeSend<A> = ((message: object) => Promise<A>) & { close(): void }

/** Liest eine Antwortzeile: ID und Antwort, oder `undefined`, wenn sie keiner Anfrage gehört. */
type ReadReply<A> = (value: unknown) => { id: number; answer: A } | undefined

function parsed(line: string): unknown {
  try {
    return JSON.parse(line)
  } catch {
    return undefined
  }
}

/** Verbindet sich mit `address`; `undefined`, wenn dort niemand lauscht. */
export function pipeClient<A>(address: string, read: ReadReply<A>, gone: A): Promise<PipeSend<A> | undefined> {
  return new Promise((ready) => {
    const waiting = new Map<number, (answer: A) => void>()
    let next = 1
    let open = false
    let buffer = ''
    const socket: Socket = connect(address, () => {
      open = true
      const send = (message: object): Promise<A> => {
        if (!open) return Promise.resolve(gone)
        const id = next++
        socket.write(`${JSON.stringify({ ...message, id })}\n`)
        return new Promise((done) => waiting.set(id, done))
      }
      ready(Object.assign(send, { close: () => socket.end() }))
    })
    socket.setEncoding('utf8')
    socket.on('error', () => ready(undefined))
    socket.on('close', () => {
      open = false
      for (const done of waiting.values()) done(gone)
      waiting.clear()
    })
    socket.on('data', (chunk: string) => {
      buffer += chunk
      for (let at = buffer.indexOf('\n'); at >= 0; at = buffer.indexOf('\n')) {
        const reply = read(parsed(buffer.slice(0, at)))
        buffer = buffer.slice(at + 1)
        if (!reply) continue
        waiting.get(reply.id)?.(reply.answer)
        waiting.delete(reply.id)
      }
    })
  })
}
