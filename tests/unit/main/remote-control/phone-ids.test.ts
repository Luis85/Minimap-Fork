/** Die Kennungen des Handys überstehen Freigabe und Neustart (remote-control/121) und verraten nichts vom Rechner. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { phoneNames } from '@src/main/device-sessions/phone-ids'
import { directDevice } from '../adapters/remote-control/paired-device'
import { shareable, shared } from './computer'

it('nennt dasselbe immer gleich, je Rechner und je Art anders, in der Form einer UUID', () => {
  const name = phoneNames('a')
  expect(name('session', 'x')).toBe(phoneNames('a')('session', 'x'))
  const others = [name('session', 'y'), name('project', 'x'), name('pull', 'x'), phoneNames('b')('session', 'x')]
  expect(new Set([name('session', 'x'), ...others]).size).toBe(5)
  expect(v.is(v.pipe(v.string(), v.uuid()), name('project', '/home/x'))).toBe(true)
})

it('findet einen offenen Chat nach einer neuen Freigabe unter derselben Kennung', async () => {
  const { open, chat, shares, host, stock } = await shared()
  await (await open()).start()
  const [row] = await chat.list()
  await shares.change({ enabled: false })
  await shares.change({ enabled: true })
  const next = await directDevice(host.mock.lastCall![0], stock)
  expect(await next.list()).toMatchObject([{ id: row!.id }])
})

it('liest einen offenen Chat, bevor nach dem Neustart jemand die Liste las, und nennt nur Berechtigten etwas', async () => {
  const { open, chat, shares, host, stock } = await shared()
  await (await open()).start()
  const [row] = await chat.list()
  await shares.change({ enabled: false })
  await shares.change({ enabled: true })
  const fresh = host.mock.lastCall![0]
  // Ohne Kopplung ist die Antwort dieselbe, ob es den Chat gibt oder nicht.
  const stranger = fresh.withToken('f'.repeat(64))
  await expect(stranger.read(row!.id)).rejects.toThrow('unavailable')
  await expect(stranger.read(crypto.randomUUID())).rejects.toThrow('unavailable')
  const next = await directDevice(fresh, stock)
  expect(await next.read(crypto.randomUUID())).toBeUndefined()
  expect(await next.read(row!.id)).toMatchObject({ history: { entries: [{ role: 'user', text: 'Test' }, {}] } })
})

it('kennt die Chats schon, bevor sie nach dem Start der App jemand fragt, und wartet auf die Projekte', async () => {
  let opened = () => {}
  const projectsOpened = new Promise<void>((done) => (opened = done))
  const { shares, host, open, stock } = shareable({ sources: { projectsOpened } })
  await (await open()).start()
  const launched = shares.launch()
  await new Promise((done) => setTimeout(done))
  expect(host).not.toHaveBeenCalled()
  opened()
  await launched
  const chat = await directDevice(host.mock.lastCall![0], stock)
  const seen = await chat.list()
  expect(seen).toHaveLength(1)
  expect(await chat.read(seen[0]!.id)).toBeDefined()
})
