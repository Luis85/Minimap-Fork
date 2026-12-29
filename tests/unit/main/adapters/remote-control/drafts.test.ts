// Eigene Seiten eines Agenten im Rahmen der Handyseite (remote-control/144): Der Rahmen schickt keinen Zugang mit, darum
// prüft dieser Test, was eine Adresse allein hergibt und welche Richtlinie die Seite bekommt.
import { request } from 'node:https'
import { afterEach, expect, it, vi } from 'vitest'
import { draftCards } from '@src/main/adapters/remote-control/draft-cards'
import type { RemotePages } from '@src/main/ports/remote-control'
import { fakeClock } from '@tests/fakes/clock'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

const row = { id: 'entwurf', title: 'Entwurf', purpose: 'report' as const, project: 'shop', changedMs: 1 }
async function computer(served = false) {
  const state = { version: 1 }
  const file = vi.fn<RemotePages['file']>(async (_id, version, name) =>
    name === 'index.html'
      ? { data: new TextEncoder().encode(`<h1>Fassung ${version}</h1>`), type: 'text/html; charset=utf-8' }
      : undefined
  )
  const pages = {
    ...fakeRemoteChat().pages,
    read: async () => ({ row, links: {}, drawn: { version: state.version, entry: 'index.html' } }),
    file
  }
  const device = await pairedDevice(fakeRemoteChat({ pages }), cleanups, undefined, undefined, served)
  const address = async () => (JSON.parse((await device.call('/page/entwurf')).data) as { draft: string }).draft
  /** Wie der Rahmen: ohne Zugang im Kopf. */
  const load = (path: string) =>
    new Promise<{ status: number | undefined; headers: Record<string, unknown>; data: string }>((resolve, reject) => {
      const sent = request(device.url + path, { rejectUnauthorized: false }, (response) => {
        let data = ''
        response.on('data', (chunk) => (data += chunk))
        response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, data }))
      })
      sent.on('error', reject)
      sent.end()
    })
  return { device, state, file, address, load }
}

it.each([false, true])(
  'liefert die veröffentlichte Fassung unter einer Adresse, die gleich bleibt, bis es eine neue gibt (Server: %s)',
  async (served) => {
    const { state, address, load } = await computer(served)
    const first = await address()
    expect(await address()).toBe(first)
    expect(await load(first)).toMatchObject({ status: 200, data: '<h1>Fassung 1</h1>' })
    state.version = 2
    const second = await address()
    expect(second).not.toBe(first)
    expect((await load(second)).data).toBe('<h1>Fassung 2</h1>')
    expect((await load(first)).data).toBe('<h1>Fassung 1</h1>')
  }
)

it('gibt der Seite nur ihre eigenen Dateien, keinen Ursprung und keine Verbindung', async () => {
  const { device, address, load } = await computer()
  const path = await address()
  const { headers } = await load(path)
  const own = device.url + path.replace('index.html', '')
  expect(headers['content-security-policy']).toBe(
    `sandbox allow-scripts allow-forms; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' ${own}; ` +
      `style-src 'unsafe-inline' ${own}; img-src data: blob: ${own}; media-src data: blob: ${own}; ` +
      `font-src data: ${own}; form-action 'none'; base-uri 'none'; frame-ancestors ${device.url}`
  )
  expect(headers).toMatchObject({
    'content-type': 'text/html; charset=utf-8',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'cache-control': 'no-store'
  })
})

it('öffnet ohne gültige Karte nichts und fragt dafür auch nicht nach', async () => {
  const { address, load, file } = await computer()
  const ticket = (await address()).split('/')[2]!
  for (const path of [
    '/draft/',
    '/draft/index.html',
    '/draft/entwurf/index.html',
    `/draft/${'0'.repeat(64)}/index.html`,
    `/draft/${ticket}`,
    `/draft/${ticket}/`
  ])
    expect([path, (await load(path)).status]).toEqual([path, 404])
  expect(file).not.toHaveBeenCalled()
  expect((await load(`/draft/${ticket}/fehlt.js`)).status).toBe(404)
})

it('endet mit der Kopplung des Geräts', async () => {
  const { device, address, load } = await computer()
  const path = await address()
  await device.devices.revoke(device.id)
  expect((await load(path)).status).toBe(404)
})

it('lässt eine Karte verfallen, wenn niemand die Seite mehr liest, und hält höchstens 64', () => {
  const clock = fakeClock(0)
  const cards = draftCards(clock.now)
  const drawn = { version: 1, entry: 'index.html' }
  const ticketOf = (address: string) => address.split('/')[2]!
  const first = ticketOf(cards.address('zugang', 'a', drawn))
  expect(ticketOf(cards.address('anderes-geraet', 'a', drawn))).not.toBe(first)
  clock.advance(9 * 60_000)
  expect(ticketOf(cards.address('zugang', 'a', drawn))).toBe(first)
  clock.advance(9 * 60_000)
  expect(cards.find(first)).toMatchObject({ token: 'zugang', page: 'a', version: 1 })
  clock.advance(2 * 60_000)
  expect(cards.find(first)).toBeUndefined()
  const many = Array.from({ length: 65 }, (_, index) => ticketOf(cards.address('zugang', `s${index}`, drawn)))
  expect(cards.find(many[0]!)).toBeUndefined()
  expect(cards.find(many[1]!)).toBeDefined()
})
