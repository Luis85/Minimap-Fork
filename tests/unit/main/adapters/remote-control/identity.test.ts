import { it, expect } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pairing, identity } from '@src/main/adapters/remote-control/identity'
import { listen } from '@src/main/adapters/remote-control'
import { request } from 'node:https'

it('koppelt über HTTPS nur einmal, merkt sich das Handy je Profil und widerruft den Zugang', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'minimap-pairing-'))
  try {
    const devices = await pairing(folder, 'chat')
    const keys = await identity(folder, ['127.0.0.1'])
    if (!keys) throw Error()
    const server = await listen(
      {
        id: 'chat',
        current: () => true,
        list: async () => [],
        read: async () => ({ sequence: 1, status: 'free', writable: true, turns: [] }),
        send: async () => true
      },
      keys,
      devices,
      0
    )
    if ('reason' in server) throw Error()
    try {
      function call(path: string, token: string, origin = serverUrl) {
        return new Promise<{ status: number | undefined; data: string }>((resolve, reject) => {
          const req = request(
            serverUrl + path,
            {
              method: path === '/pair' ? 'POST' : 'GET',
              ca: keys?.cert,
              headers: { Origin: origin, Authorization: 'Bearer ' + token }
            },
            (res) => {
              let data = ''
              res.on('data', (chunk) => {
                data += chunk
              })
              res.on('end', () => resolve({ status: res.statusCode, data }))
            }
          )
          req.on('error', reject)
          req.end()
        })
      }
      const serverUrl = server.url
      const code = server.code
      expect((await call('/chat', code)).status).toBe(401)
      expect((await call('/pair', code, 'https://example.org')).status).toBe(401)
      const result = await call('/pair', code)
      expect(result.status).toBe(200)
      expect(server.code).toBe('')
      expect((await call('/pair', code)).status).toBe(401)
      expect((await call('/sessions', result.data)).status).toBe(200)
      expect((await pairing(folder, 'chat')).allows(result.data)).toBe(true)
      expect((await pairing(folder, 'other')).allows(result.data)).toBe(false)
      expect(server.details?.().checked).toBe(true)
      expect(devices.controls(result.data)).toBe(false)
      const first = devices.devices()[0]!
      await devices.manage(first.id, true)
      expect(devices.controls(result.data)).toBe(true)
      devices.invite()
      const second = await call('/pair', devices.invitation())
      expect(second.status).toBe(200)
      expect(devices.devices()).toHaveLength(2)
      expect(devices.controls(second.data)).toBe(false)
      expect((await pairing(folder, 'chat')).controls(result.data)).toBe(true)
      await devices.manage(first.id)
      expect(devices.allows(result.data)).toBe(false)
      expect(devices.allows(second.data)).toBe(true)
      await server.forget()
      expect(devices.allows(second.data)).toBe(false)
      expect((await call('/chat', result.data)).status).toBe(401)
      expect((await pairing(folder, 'chat')).allows(result.data)).toBe(false)
    } finally {
      server.dispose()
    }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})
