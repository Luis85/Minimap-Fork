import { X509Certificate } from 'node:crypto'
import { messages } from '../../../shared/i18n/current'
import { remoteCommand, remoteAction } from '../../../shared/remote'
import { checkLocal, firewall } from './diagnostics'
import { manifest, worker } from './install'
import { stream } from './stream'
import { addresses, identity, pairing, privateAddress } from './identity'
import { createServer } from 'node:https'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import type { PlatformId } from '../../ports/host-platform'
import type { RemoteChat, RemoteControl } from '../../ports/remote-control'
import { mobilePage, script } from './page'

type Icons = (size: number) => Buffer
async function body(request: IncomingMessage) {
  const size = Number(request.headers['content-length'])
  if (!Number.isInteger(size) || size <= 0 || size > 32768) return
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(chunk)
  const parsed = v.safeParse(v.pipe(v.string(), v.parseJson()), Buffer.concat(chunks).toString())
  return parsed.success ? parsed.output : undefined
}

async function respond(
  request: IncomingMessage,
  response: ServerResponse,
  chat: RemoteChat,
  devices: Awaited<ReturnType<typeof pairing>>,
  icons?: Icons
) {
  const finish = (status: number, data: string | Buffer = '', kind = 'text/plain') => {
    response.writeHead(status, {
      'Content-Type': kind + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'none'; manifest-src 'self'; worker-src 'self'; img-src 'self'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    })
    response.end(data)
  }
  const { headers, socket, method, url } = request
  const host = socket.localAddress + ':' + socket.localPort
  if (
    (socket.remoteAddress !== '127.0.0.1' && !privateAddress(socket.remoteAddress ?? '')) ||
    headers.host !== host ||
    !chat.current()
  )
    return finish(403)
  if (method === 'HEAD' && url === '/health') return finish(204)
  if (method === 'GET' && url === '/manifest.webmanifest') return finish(200, manifest, 'application/manifest+json')
  if (method === 'GET' && url === '/worker.js')
    return finish(200, worker(messages().nativeChat.remote.offline), 'text/javascript')
  if (method === 'GET' && icons && (url === '/icon-192.png' || url === '/icon-512.png'))
    return finish(200, icons(url === '/icon-192.png' ? 192 : 512), 'image/png')
  if (method === 'GET' && url === '/') return finish(200, mobilePage(devices.scope), 'text/html')
  if (method === 'GET' && url === '/phone.js') return finish(200, script, 'text/javascript')
  const token = headers.authorization?.match(/^Bearer ([0-9a-f]{32,64})$/)?.[1] ?? ''
  if (method === 'POST' && url === '/pair' && headers.origin === 'https://' + host) {
    const agent = headers['user-agent'] ?? ''
    const name = agent.match(/iPhone|iPad|Android|Windows|Macintosh|Linux/i)?.[0] ?? ''
    const credential = await devices.exchange(token, name)
    if (!credential || !chat.current()) return finish(401)
    return finish(200, credential)
  }
  if (!devices.allows(token)) return finish(401)
  if (method === 'GET' && url?.startsWith('/events/')) {
    const id = url.slice(8)
    if (id && !v.is(v.pipe(v.string(), v.uuid()), id)) return finish(400)
    response.setHeader('X-Minimap-Device', devices.label(token) ?? '')
    const control = devices.controls(token)
    return stream(response, chat, id, () => devices.allows(token) && devices.controls(token) === control)
  }
  if (method === 'GET' && url === '/sessions') {
    const rows = await chat.list()
    if (!chat.current() || !devices.allows(token)) return finish(401)
    return finish(200, JSON.stringify(rows), 'application/json')
  }
  if (method === 'GET' && url?.startsWith('/chat/')) {
    const view = await chat.read(url.slice(6))
    if (!chat.current() || !devices.allows(token)) return finish(401)
    if (!view) return finish(404)
    const control = devices.controls(token)
    return finish(
      200,
      JSON.stringify({ ...view, control, ...(!control && { requests: undefined }) }),
      'application/json'
    )
  }
  if (
    method !== 'POST' ||
    (url !== '/prompt' && url !== '/action') ||
    headers.origin !== 'https://' + host ||
    headers['content-type'] !== 'application/json'
  )
    return finish(403)
  const input = await body(request)
  const allowed = () => chat.current() && devices.allows(token)
  if (!allowed()) return finish(401)
  if (url === '/action') {
    const action = v.safeParse(remoteAction, input)
    if (!action.success) return finish(400)
    const authorized = () => allowed() && devices.controls(token)
    if (!authorized() || !chat.act) return finish(403)
    return finish((await chat.act(action.output, authorized)) ? 204 : 409)
  }
  const parsed = v.safeParse(remoteCommand, input)
  if (!parsed.success) return finish(400)
  const draft = parsed.output
  finish((await chat.send(draft.id, draft.prompt, draft.sequence, allowed)) ? 204 : 409)
}
export async function serveRemote(chat: RemoteChat, icons: Icons, platform: PlatformId): ReturnType<RemoteControl> {
  const folder = join(homedir(), '.minimap-remote')
  try {
    const ips = addresses()
    if (!ips.length) return { reason: 'network' }
    const credentials = await identity(folder, ips)
    if (!credentials) return { reason: 'certificate' }
    return await listen(chat, credentials, await pairing(folder, chat.id), 47831, icons, platform)
  } catch {
    return { reason: 'certificate' }
  }
}

export function listen(
  chat: RemoteChat,
  { key, cert, address, custom = false }: { key: string; cert: string; address: string; custom?: boolean },
  devices: Awaited<ReturnType<typeof pairing>>,
  port = 47831,
  icons?: Icons,
  platform?: PlatformId
): ReturnType<RemoteControl> {
  const server = createServer(
    { key, cert, minVersion: 'TLSv1.2', requestTimeout: 10000, headersTimeout: 5000, handshakeTimeout: 5000 },
    (req, res) => {
      void respond(req, res, chat, devices, icons).catch(() => res.destroy())
    }
  )
  server.maxConnections = 64
  server.setTimeout(15000)
  function dispose() {
    server.close()
    server.closeAllConnections()
  }
  return new Promise((resolve) => {
    server.on('error', () => {
      dispose()
      resolve({ reason: 'network' })
    })
    server.listen(port, address, () => {
      const bound = server.address()
      if (!bound || typeof bound === 'string' || !chat.current()) {
        dispose()
        resolve({ reason: 'network' })
        return
      }
      const url = 'https://' + address + ':' + bound.port
      const fingerprint = new X509Certificate(cert).fingerprint256
      void Promise.all([
        checkLocal(url, cert),
        platform === 'win32' ? firewall(address, bound.port) : ('unknown' as const)
      ]).then(
        ([checked, rule]) => {
          if (!chat.current() || !checked) {
            dispose()
            resolve({ reason: 'network' })
            return
          }
          resolve({
            url,
            details: () => ({ fingerprint, custom, checked, firewall: rule, devices: devices.devices() }),
            manage: devices.manage,
            invite: devices.invite,
            get code() {
              return devices.invitation()
            },
            remembered: devices.remembered,
            forget: devices.forget,
            dispose
          })
        },
        () => {
          dispose()
          resolve({ reason: 'network' })
        }
      )
    })
  })
}
