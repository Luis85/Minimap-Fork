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
import { deviceStock } from '@tests/support/device-stock'

interface Reply {
  status: number | undefined
  data: string
}

/** `patienceMs`: wie lange der Server auf ein Angebot oder einen Start wartet. `cleanups` räumt der Aufrufer nach dem Test in umgekehrter Reihenfolge ab. */
export async function pairedDevice(
  chat: RemoteChat,
  cleanups: (() => unknown)[],
  rights?: Partial<DeviceRights>,
  patienceMs?: number
) {
  const folder = await mkdtemp(join(tmpdir(), 'minimap-device-'))
  cleanups.push(() => rm(folder, { recursive: true, force: true }))
  const stock = deviceStock()
  const { devices } = stock
  await devices.start()
  const keys = await identity(folder, ['127.0.0.1'])
  if (!keys) throw Error()
  const server = await listen(chat, keys, pairing(devices, chat.id), { page: new Map(), patienceMs }, 0)
  if ('reason' in server) throw Error()
  cleanups.push(() => server.dispose())
  const { url } = server
  function send(path: string, bearer: string, body?: object) {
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
  const { id } = devices.list()[0]!
  if (rights) await devices.setRights(id, rights)
  return {
    folder,
    url,
    server,
    token,
    stock,
    devices,
    grant: (next: Partial<DeviceRights>) => devices.setRights(id, next),
    call: (path: string, body?: object) => call(path, token, body),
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
