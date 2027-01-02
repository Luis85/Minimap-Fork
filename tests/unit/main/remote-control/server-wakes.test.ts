/**
 * Wecken, wenn die Freigabe vom Terminal kommt (remote-control/365, 369): derselbe Weg wie in der App, derselbe Bestand,
 * auch über einen Wechsel hinweg.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { checks, plan, pull, wokenChat } from './woken-chat'

const MINUTE = 60_000
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

/** Ein Chat, den die App freigibt; das Terminal schaltet dieselbe Freigabe ein. */
async function beside() {
  const parts = await wokenChat()
  const { shares, chat, id } = parts
  return {
    ...parts,
    app: (enabled: boolean) => shares.change({ enabled }),
    server: async (on: boolean) => (on ? shares.join('terminal') : shares.leave('terminal')),
    /** Was das Handy von diesem Chat sieht. */
    atServer: async () => (await chat().read(id))!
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

it('gelten beide Gründe, weckt Minimap einmal; fällt einer weg, geht es weiter', async () => {
  const { server, agent, mine, subscribed, publish, finish, pass, prompts } = await beside()
  await server(true)
  await subscribed({ event: checks })
  await finish()
  publish(checks, { ...pull, outcome: 'passed' })
  await pass(3 * MINUTE)
  expect(prompts()).toHaveLength(1)
  await finish()

  await server(false)
  expect(agent.list(mine)).toMatchObject({ value: { subscriptions: [{ event: checks }] } })
  publish(checks, { ...pull, commit: 'b'.repeat(40), outcome: 'failed' })
  await pass(3 * MINUTE)
  expect(prompts()).toHaveLength(2)
})

it('das Handy beendet einzelne Abos und das Wecken, auch wenn nur das Terminal freigibt', async () => {
  const { app, server, agent, mine, id, subscribed, chat, atServer } = await beside()
  await subscribed({ event: checks }, { file: plan })
  await app(false)
  await server(true)
  const order = (part: object) => chat().act({ id, sequence: 0, decision: 'events', ...part } as never, () => true)
  const [first] = (await atServer()).events!.items
  expect(await order({ change: 'end', subscription: first!.id })).toEqual({ value: true })
  expect((await atServer()).events).toMatchObject({ allowed: true, items: [expect.anything()] })
  expect(await order({ change: 'forbid' })).toEqual({ value: true })
  expect((await atServer()).events).toMatchObject({ allowed: false, items: [] })
  expect(agent.list(mine)).toMatchObject({ value: { allowed: false, subscriptions: [] } })
})

it('ein Ja zu Ereignissen gilt als gemerkte Erlaubnis: Fehlt das Recht, nennt der Rechner den Chat und nimmt es zurück', async () => {
  const { shares, stock, id, item, subscribed, chat, wakes } = await beside()
  await subscribed({ event: checks })
  const change = (settings: object) => shares.change({ enabled: true, inspect: true, ...settings })
  expect((await change({})).left).toBeUndefined()
  await chat().act({ id, sequence: 0, decision: 'events', change: 'allow' }, () => true)
  const device = stock.devices.list().at(-1)!.id
  await stock.devices.setRights(device, { control: false, start: true })
  const { sessionId } = item().snapshot
  expect((await change({})).left).toMatchObject([{ session: sessionId, project: 'root' }])
  expect((await change({ inspect: false, takeBack: sessionId })).left).toBeUndefined()
  expect(wakes.of(sessionId)?.events).toMatchObject({ allowed: false, items: [], news: [] })
})
