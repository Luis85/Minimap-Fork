/** Der lokale Server mit einem gekoppelten Gerät: Aufrufe gehen über HTTPS wie vom Handy, mit gültigem Zugang. */
import { mkdtemp, rm } from 'node:fs/promises'
import { request } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { listen } from '@src/main/adapters/remote-control'
import { identity } from '@src/main/adapters/remote-control/identity'
import { pairing } from '@src/main/adapters/remote-control/pairing'
import type { RemoteChat } from '@src/main/ports/remote-control'
import type { DeviceRights } from '@src/shared/agent-api/devices'
import { deviceStock, pairOne } from '@tests/support/device-stock'

type Stock = ReturnType<typeof deviceStock>
const computers = new WeakMap<RemoteChat, { host: RemoteChat; stock: Stock }>()

async function identify({ devices }: Stock, token: string, rights?: Partial<DeviceRights>) {
  const device = devices.recognize(token)
  if (!device) throw new Error('Das Testgerät wurde nicht gekoppelt.')
  if (rights) {
    const changed = await devices.setRights(device.id, rights)
    if ('reason' in changed) throw new Error(changed.reason)
  }
  return device.id
}

/** Das Token eines eigenen Geräts mit beiden Rechten. */
export async function deviceToken(stock: Stock) {
  const token = await pairOne(stock.devices)
  await identify(stock, token, { control: true, start: true })
  return token
}

/** Direkte Aufrufe am Testrechner kommen von einem eigenen Gerät. Über HTTPS koppelt sich ein weiteres. */
export async function directDevice(host: RemoteChat, stock: Stock) {
  const token = await deviceToken(stock)
  const chat = host.withToken(token)
  computers.set(chat, { host, stock })
  return chat
}

interface Reply {
  status: number | undefined
  data: string
}

/** `patienceMs`: wie lange der Server auf ein Angebot oder einen Start wartet. `cleanups` räumt der Aufrufer nach dem Test in umgekehrter Reihenfolge ab. `served`: wie an `minimap serve --remote`. */
export async function pairedDevice(
  chat: RemoteChat,
  cleanups: (() => unknown)[],
  rights?: Partial<DeviceRights>,
  patienceMs?: number,
  served?: boolean
) {
  const folder = await mkdtemp(join(tmpdir(), 'minimap-device-'))
  cleanups.push(() => rm(folder, { recursive: true, force: true }))
  const computer = computers.get(chat)
  const stock = computer?.stock ?? deviceStock()
  const { devices } = stock
  if (!computer) await devices.start()
  const keys = await identity(folder, ['127.0.0.1'])
  if (!keys) throw Error()
  let invitation = pairing(devices, chat.id)
  const launch = async (host: RemoteChat, invite: boolean) => {
    invitation = pairing(devices, host.id)
    if (invite && devices.any()) invitation.invite()
    const result = await listen(host, keys, invitation, { page: new Map(), patienceMs, served }, 0)
    if ('reason' in result) throw Error(result.reason)
    return result
  }
  let server = await launch(computer?.host ?? chat, true)
  cleanups.push(() => server.dispose())
  function send(path: string, bearer: string, body?: object) {
    const { url } = server
    const text = body && JSON.stringify(body)
    const headers = {
      Origin: url,
      Authorization: 'Bearer ' + bearer,
      ...(text && { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) })
    }
    const sent = request(url + path, { method: path === '/pair' || text ? 'POST' : 'GET', ca: keys?.cert, headers })
    sent.end(text)
    return sent
  }
  const call = (path: string, bearer: string, body?: object) =>
    new Promise<Reply>((resolve, reject) => {
      const sent = send(path, bearer, body)
      sent.on('error', reject)
      sent.on('response', (response) => {
        let data = ''
        response.on('data', (chunk) => (data += chunk))
        response.on('end', () => resolve({ status: response.statusCode, data }))
      })
    })
  const token = (await call('/pair', server.code)).data
  const id = await identify(stock, token, rights)
  return {
    id,
    folder,
    get url() {
      return server.url
    },
    get server() {
      return server
    },
    /** Neue Freigabe am selben Rechner, ohne das Handy erneut zu koppeln. */
    async restart(host: RemoteChat) {
      server.dispose()
      server = await launch(host, false)
    },
    token,
    stock,
    devices,
    grant: (next: Partial<DeviceRights>) => devices.setRights(id, next),
    send: (path: string, body: object) => send(path, token, body),
    call: (path: string, body?: object) => call(path, token, body),
    /** Die Kopfzeilen einer Antwort. */
    headersOf: (path: string) =>
      new Promise<Record<string, unknown>>((resolve, reject) => {
        const sent = send(path, token)
        sent.on('error', reject)
        sent.on('response', (response) => {
          response.resume()
          resolve(response.headers)
        })
      }),
    /** Koppelt ein zweites Gerät und gibt seine Aufrufe. */
    async another() {
      invitation.invite()
      const second = (await call('/pair', invitation.invitation())).data
      return (path: string, body?: object) => call(path, second, body)
    },
    /** Der offene Strom der Änderungen: seine Kopfzeilen und sein Ende. */
    follow: () =>
      new Promise<{ headers: Record<string, unknown>; ended: Promise<void> }>((resolve, reject) => {
        const sent = send('/events/', token)
        sent.on('error', reject)
        sent.on('response', (response) => {
          response.resume()
          resolve({ headers: response.headers, ended: new Promise((done) => response.on('end', done)) })
        })
      })
  }
}
