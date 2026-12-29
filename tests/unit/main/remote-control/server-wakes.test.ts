/**
 * Wecken am Server (remote-control/365): derselbe Weg wie in der App, derselbe Bestand. Laufen beide Freigaben in einem
 * Kern, weckt und antwortet nur eine.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteControl } from '@src/main/ports/remote-control'
import { remoteShares } from '@src/main/remote-control'
import { shareSources } from '@src/main/device-sessions'
import { servedSources } from '@src/main/device-sessions/served'
import { fakeRemoteShare } from '@tests/fakes/remote-share'
import { deviceToken } from '../adapters/remote-control/paired-device'
import { root } from './computer'
import { checks, plan, pull, wokenChat } from './woken-chat'

const MINUTE = 60_000
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

/** Ein Chat, den die App freigibt, und daneben die Freigabe eines Servers im selben Kern. */
async function beside() {
  const parts = await wokenChat()
  const { sessions, sources, stock, shares } = parts
  const { devices, certificate, admin } = stock
  const host = vi.fn<RemoteControl>(async () => fakeRemoteShare())
  const server = remoteShares(
    shareSources(
      sessions,
      servedSources(sources, { host, devices, certificate }, () => [root])
    )
  )
  const token = await deviceToken(stock)
  return {
    ...parts,
    app: (enabled: boolean) => shares.change({ enabled }),
    server: (enabled: boolean) => server.change({ enabled }, admin),
    /** Was das Handy am Server von diesem Chat sieht. */
    async atServer() {
      const chat = host.mock.lastCall![0].withToken(token)
      const [row] = await chat.list()
      return (await chat.read(row!.id))!
    }
  }
}

it('der Agent abonniert, sieht nach, beendet und legt sich wieder vor, auch ohne die App', async () => {
  const { app, server, agent, mine, subscribe, decide, atServer, asked } = await beside()
  await app(false)
  expect(await subscribe({ event: checks })).toEqual({ reason: 'unavailable' })
  await server(true)

  const done = subscribe({ event: checks })
  await vi.waitFor(() => expect(asked()).toHaveLength(1))
  expect((await atServer()).requests).toMatchObject([{ kind: 'events' }])
  await decide('approve')
  expect(await done).toMatchObject({ value: { subscription: expect.any(String) } })
  expect(await subscribe({ file: plan })).toHaveProperty('value')
  expect(agent.list(mine)).toMatchObject({
    value: { allowed: true, subscriptions: [{ event: checks }, { file: plan }] }
  })
  expect((await atServer()).events?.items).toHaveLength(2)

  expect(await agent.schedule({ ...mine, minutes: 10, reason: 'Nachsehen' })).toHaveProperty('value.at')
  expect(agent.scheduled(mine)).toMatchObject({ value: { scheduled: { reason: 'Nachsehen' } } })
  expect(agent.unschedule(mine)).toEqual({ value: { ended: true } })
  expect(agent.unsubscribe(mine)).toEqual({ value: { ended: 2 } })
  expect(agent.list(mine)).toMatchObject({ value: { subscriptions: [] } })
})

it('Abo und Wiedervorlage überstehen Neustart und Wechsel, und jedes weckt genau einmal', async () => {
  const { app, server, agent, mine, subscribed, publish, write, finish, pass, prompts } = await beside()
  await subscribed({ event: checks }, { file: plan })
  await agent.schedule({ ...mine, minutes: 30, reason: 'Nachsehen' })
  await finish()
  await app(false)
  await server(true)
  publish(checks, { ...pull, outcome: 'passed' })
  await pass()
  expect(prompts()).toHaveLength(1)
  await finish()

  await server(false)
  write('zwei')
  await server(true)
  await pass(3 * MINUTE)
  expect(prompts()).toHaveLength(2)
  expect(prompts()[1]).toContain(plan)
  await finish()

  await server(false)
  await app(true)
  await pass(31 * MINUTE)
  expect(prompts()).toHaveLength(3)
  expect(prompts()[2]).toContain('Nachsehen')
  await finish()
  await pass(5 * MINUTE)
  expect(prompts()).toHaveLength(3)
})

it('laufen App und Server zugleich, weckt nur eine; endet sie, übernimmt die andere', async () => {
  const { app, server, agent, mine, subscribed, publish, finish, pass, prompts } = await beside()
  await server(true)
  await subscribed({ event: checks })
  await finish()
  publish(checks, { ...pull, outcome: 'passed' })
  await pass(3 * MINUTE)
  expect(prompts()).toHaveLength(1)
  await finish()

  await app(false)
  expect(agent.list(mine)).toMatchObject({ value: { subscriptions: [{ event: checks }] } })
  publish(checks, { ...pull, commit: 'b'.repeat(40), outcome: 'failed' })
  await pass(3 * MINUTE)
  expect(prompts()).toHaveLength(2)
})
