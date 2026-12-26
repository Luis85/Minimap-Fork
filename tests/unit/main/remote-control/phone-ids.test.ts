/** Die Kennungen des Handys überstehen Freigabe und Neustart (remote-control/121) und verraten nichts vom Rechner. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { phoneNames } from '@src/main/remote-control/phone-ids'
import { shareable, shared } from './computer'

it('nennt dasselbe immer gleich, je Rechner und je Art anders, in der Form einer UUID', () => {
  const name = phoneNames('a')
  expect(name('session', 'x')).toBe(phoneNames('a')('session', 'x'))
  const others = [name('session', 'y'), name('project', 'x'), name('pull', 'x'), phoneNames('b')('session', 'x')]
  expect(new Set([name('session', 'x'), ...others]).size).toBe(5)
  expect(v.is(v.pipe(v.string(), v.uuid()), name('project', '/home/x'))).toBe(true)
})

it('findet einen offenen Chat nach einer neuen Freigabe unter derselben Kennung', async () => {
  const { open, chat, shares, host } = await shared()
  await (await open()).start()
  const [row] = await chat.list()
  await shares.change({ enabled: false })
  await shares.change({ enabled: true })
  const next = host.mock.lastCall![0]
  expect(await next.list()).toMatchObject([{ id: row!.id }])
})

it('kennt die Chats schon, bevor sie nach dem Start der App jemand fragt, und wartet auf die Projekte', async () => {
  let opened = () => {}
  const projectsOpened = new Promise<void>((done) => (opened = done))
  const { shares, host, open } = shareable({ sources: { projectsOpened } })
  await (await open()).start()
  const launched = shares.launch()
  await new Promise((done) => setTimeout(done))
  expect(host).not.toHaveBeenCalled()
  opened()
  await launched
  const chat = host.mock.lastCall![0]
  const seen = await chat.list()
  expect(seen).toHaveLength(1)
  expect(await chat.read(seen[0]!.id)).toBeDefined()
})
