import { platform } from '../platform'
import {
  createHash,
  createHmac,
  generateKeyPairSync,
  randomBytes,
  randomUUID,
  sign,
  verify,
  timingSafeEqual
} from 'node:crypto'
import { createConnection, createServer, type Socket } from 'node:net'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import type { InboxConnection, InboxHandler, InboxIdentity, InboxLease, InboxResult } from '../../ports/inbox-host'
import { parsedJson } from '../../../shared/workflow/repo-config'

const refused = { reason: 'unavailable' } as const
const maxBytes = 1_048_576
const nonce = () => randomBytes(32).toString('hex')
const hex = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))
const proof = v.strictObject({
  ephemeral: v.boolean(),
  managed: v.boolean(),
  key: v.pipe(v.string(), v.maxLength(128)),
  signature: v.pipe(v.string(), v.maxLength(120)),
  mac: hex
})
const greeting = v.strictObject({ nonce: hex, mac: hex })
const frame = v.strictObject({ payload: v.string(), mac: hex })

export function newInboxIdentity(): InboxIdentity {
  const pair = generateKeyPairSync('ed25519')
  return {
    publicKey: pair.publicKey.export({ format: 'der', type: 'spki' }).toString('base64'),
    sign: (challenge) => sign(null, Buffer.from(challenge), pair.privateKey).toString('base64')
  }
}

// Jede Richtung trägt eine eigene laufende Nummer, damit eine Antwort weder als
// zweiter Auftrag noch auf einer anderen Verbindung wiederholt werden kann.
function mac(secret: string, ...parts: string[]) {
  return createHmac('sha256', secret).update(JSON.stringify(parts)).digest('hex')
}
function same(a: string, b: string) {
  return timingSafeEqual(Buffer.from(a), Buffer.from(b))
}
async function* lines(socket: Socket) {
  socket.setTimeout(15000, () => socket.destroy())
  socket.setEncoding('utf8')
  let rest = ''
  for await (const part of socket) {
    rest += String(part)
    if (Buffer.byteLength(rest) > maxBytes) return
    const at = rest.indexOf('\n')
    if (at < 0) continue
    if (at !== rest.length - 1) return
    yield rest.slice(0, at)
    rest = ''
  }
}

type Lines = ReturnType<typeof lines>
async function next<T extends v.GenericSchema>(source: Lines, schema: T) {
  const line = await source.next()
  if (line.done) return
  const decoded = v.safeParse(schema, parsedJson(line.value))
  if (decoded.success) return decoded.output
}
function send(socket: Socket, value: unknown) {
  const line = JSON.stringify(value) + '\n'
  if (Buffer.byteLength(line) > maxBytes) return false
  socket.write(line)
  return true
}
function writeFrame(socket: Socket, secret: string, context: string, value: unknown) {
  const payload = JSON.stringify(value)
  return send(socket, { payload, mac: mac(secret, context, payload) })
}
async function readFrame(source: Lines, secret: string, context: string) {
  const packet = await next(source, frame)
  if (!packet || !same(packet.mac, mac(secret, context, packet.payload))) return
  return { value: parsedJson(packet.payload) }
}

async function serve(socket: Socket, secret: string, receive: InboxHandler) {
  const input = lines(socket)
  const challenge = nonce()
  send(socket, { nonce: challenge, mac: mac(secret, 'server', challenge) })
  const answer = await next(input, proof)
  if (
    !answer ||
    !same(
      answer.mac,
      mac(secret, 'client', challenge, answer.key, String(answer.ephemeral) + ':' + String(answer.managed))
    )
  )
    return
  const key = Buffer.from(answer.key, 'base64')
  if (
    !verify(
      null,
      Buffer.from(challenge + ':' + String(answer.ephemeral) + ':' + String(answer.managed)),
      { key, format: 'der', type: 'spki' },
      Buffer.from(answer.signature, 'base64')
    )
  )
    return
  const connection = new AbortController()
  socket.once('close', () => connection.abort())
  socket.once('end', () => connection.abort())
  const peer = {
    signal: connection.signal,
    ephemeral: answer.ephemeral,
    managed: answer.managed,
    principalId: createHash('sha256').update(key).digest('hex'),
    connectionId: randomUUID()
  }
  send(socket, mac(secret, 'ready', challenge))
  socket.setTimeout(0)
  for (let seq = 0; !socket.destroyed; seq++) {
    const request = await readFrame(input, secret, challenge + ':request:' + seq)
    if (!request) return
    const reply = await receive(peer, request.value)
    if (!writeFrame(socket, secret, challenge + ':reply:' + seq, reply)) return
  }
}

function connection(socket: Socket, input: Lines, secret: string, challenge: string): InboxConnection {
  let seq = 0
  let tail = Promise.resolve<unknown>(undefined)
  async function exchange(value: unknown) {
    const current = seq++
    if (socket.destroyed || !writeFrame(socket, secret, challenge + ':request:' + current, value)) {
      socket.destroy()
      return refused
    }
    socket.setTimeout(30000)
    const result = await readFrame(input, secret, challenge + ':reply:' + current)
    socket.setTimeout(0)
    if (!result) socket.destroy()
    return result?.value ?? refused
  }
  return {
    request(value) {
      tail = tail
        .then(() => exchange(value))
        .catch(() => {
          socket.destroy()
          return refused
        })
      return tail
    },
    close: () => {
      socket.destroy()
    }
  }
}

async function dial(path: string, secret: string, identity: InboxIdentity): Promise<InboxResult<InboxConnection>> {
  const socket = createConnection(path)
  socket.on('error', () => socket.destroy())
  try {
    const input = lines(socket)
    const server = await next(input, greeting)
    if (server && same(server.mac, mac(secret, 'server', server.nonce))) {
      const key = identity.publicKey
      const ephemeral = identity.ephemeral ?? false
      const managed = identity.managed ?? false
      send(socket, {
        key,
        ephemeral,
        managed,
        signature: identity.sign(server.nonce + ':' + String(ephemeral) + ':' + String(managed)),
        mac: mac(secret, 'client', server.nonce, key, String(ephemeral) + ':' + String(managed))
      })
      const ready = await next(input, hex)
      if (ready && same(ready, mac(secret, 'ready', server.nonce))) {
        socket.setTimeout(0)
        return { value: connection(socket, input, secret, server.nonce) }
      }
    }
  } catch {
    /* Kanalaufbau fehlgeschlagen. */
  }
  socket.destroy()
  return refused
}

export function endpoint(id: string) {
  const name = 'minimap-' + id
  return platform.id === 'win32' ? '\\\\.\\pipe\\' + name : join(tmpdir(), name)
}

export async function listen(path: string, secret: string, receive: InboxHandler) {
  const sockets = new Set<Socket>()
  const server = createServer((socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
    socket.on('error', () => socket.destroy())
    void serve(socket, secret, receive)
      .catch(() => undefined)
      .finally(() => socket.destroy())
  })
  server.maxConnections = 64
  server.listen(path)
  await once(server, 'listening')
  server.on('error', () => server.close())
  return () =>
    new Promise<void>((resolve) => {
      for (const socket of sockets) socket.destroy()
      server.close(() => resolve())
    })
}

export function lease(path: string, secret: string, close?: () => Promise<void>): InboxLease {
  return {
    owner: !!close,
    connect: (identity = newInboxIdentity()) => dial(path, secret, identity),
    dispose: close ?? (async () => {})
  }
}
