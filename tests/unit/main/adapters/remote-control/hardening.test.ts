// Fehlversuche beim Koppeln im Protokoll (agenten-zugriff/58). Den Bestand der Geräte prüft
// tests/unit/main/agent-api/paired-devices*.test.ts.
import { mkdtemp, rm } from 'node:fs/promises'
import { request } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listen } from '@src/main/adapters/remote-control'
import { identity } from '@src/main/adapters/remote-control/identity'
import { pairing } from '@src/main/adapters/remote-control/pairing'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { deviceStock } from '@tests/support/device-stock'

const wrongFor = (code: string) => (code === '000000' ? '000001' : '000000')
let folder: string

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'minimap-hardening-'))
})
afterEach(async () => {
  vi.useRealTimers()
  await rm(folder, { recursive: true, force: true })
})

describe('Fehlversuche im Protokoll', () => {
  it('nennt jeden falschen Code und das Ende der Einladung mit dem Absender, nie den Code', async () => {
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
    const devices = pairing(deviceStock().devices, 'profil', log)
    const code = devices.invitation()
    const wrong = wrongFor(code)
    for (let i = 0; i < 5; i++) expect(await devices.exchange(wrong, 'iPhone', '192.168.1.7')).toBeUndefined()
    expect(devices.invitation()).toBe('')
    const sender = '192.168.1.7'
    expect(log.warn.mock.calls.map(([, details]) => details)).toEqual([
      ...[4, 3, 2, 1, 0].map((left) => ({ reason: 'wrong-code', sender, left })),
      { reason: 'invitation-ended', cause: 'wrong-codes', sender }
    ])
    devices.invite()
    const right = devices.invitation()
    const token = (await devices.exchange(right, '', '192.168.1.8')) ?? ''
    expect(token).toMatch(/^[0-9a-f]{64}$/)
    expect(log.info.mock.calls.map(([, details]) => details)).toEqual([
      { reason: 'invitation-ended', cause: 'paired', sender: '192.168.1.8' }
    ])
    const written = JSON.stringify([log.info.mock.calls, log.warn.mock.calls, log.error.mock.calls])
    for (const secret of [code, wrong, right, token]) expect(written).not.toContain(secret)
  })

  it('schreibt ohne offene Einladung je Absender höchstens eine Zeile je Minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
    const devices = pairing(deviceStock().devices, 'profil', log)
    await devices.exchange(devices.invitation())
    // 1 000 Versuche in 100 Sekunden.
    for (let i = 0; i < 1000; i++) {
      expect(await devices.exchange('123456', '', '192.168.1.7')).toBeUndefined()
      vi.advanceTimersByTime(100)
    }
    expect(log.warn.mock.calls).toEqual(
      Array.from({ length: 2 }, () => [
        'remote-control.pairing.unlimited',
        { reason: 'no-invitation', sender: '192.168.1.7' }
      ])
    )
    await devices.exchange('123456', '', '192.168.1.8')
    expect(log.warn).toHaveBeenCalledTimes(3)
  })

  it('bekommt die Adresse vom Server, auch bei einer Anfrage ohne Code', async () => {
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
    const devices = pairing(deviceStock().devices, 'profil', log)
    const keys = await identity(folder, ['127.0.0.1'])
    if (!keys) throw Error('Kein Zertifikat')
    const server = await listen(fakeRemoteChat(), keys, devices, { page: new Map() }, 0)
    if ('reason' in server) throw Error(server.reason)
    const pair = (code: string) =>
      new Promise<number | undefined>((resolve, reject) => {
        const headers = { Origin: server.url, Authorization: 'Bearer ' + code }
        const sent = request(server.url + '/pair', { method: 'POST', ca: keys.cert, headers }, (response) => {
          response.resume()
          resolve(response.statusCode)
        })
        sent.on('error', reject)
        sent.end()
      })
    try {
      expect([await pair(wrongFor(server.code)), await pair('kein Code')]).toEqual([401, 401])
    } finally {
      server.dispose()
    }
    expect(log.warn.mock.calls.map(([, details]) => details)).toEqual([
      { reason: 'wrong-code', sender: '127.0.0.1', left: 4 },
      { reason: 'no-code', sender: '127.0.0.1' }
    ])
  })

  it('zählt auch falsche Codes, wenn schon 16 Geräte gekoppelt sind', async () => {
    const { devices: stock } = deviceStock()
    const devices = pairing(stock, 'profil')
    for (let i = 0; i < 16; i++) {
      devices.invite()
      await devices.exchange(devices.invitation())
    }
    devices.invite()
    expect(await devices.exchange(devices.invitation())).toBeUndefined()
    for (let i = 0; i < 5; i++) await devices.exchange(wrongFor(devices.invitation()))
    expect(devices.invitation()).toBe('')
    expect(stock.list()).toHaveLength(16)
  })
})
