/** Einen Chat nach Zeit wecken (remote-control/139): täglich durch den Menschen, einmal durch seinen Agenten. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APART_MS, MOST_A_DAY } from '@src/main/device-sessions/wake-limits'
import { nextDaily } from '@src/main/device-sessions/wake-time'
import { sid } from '@tests/fakes/session-id'
import { root } from './computer'
import { checks, pull, wokenChat } from './woken-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const on372 = { event: checks, where: { number: '372' } }

/** Ein Chat, dessen Mensch und Agent ihn nach Zeit wecken lassen; sein erster Auftrag ist fertig. */
async function timedChat(own?: Parameters<typeof wokenChat>[0]) {
  const made = await wokenChat(own)
  const { agent, chat, clock, decide, finish, id, mine } = made
  await finish()
  /** Die Uhrzeit, die es in so vielen Minuten ist. */
  const timeIn = (minutes: number): string => {
    const at = new Date(clock.now() + minutes * MINUTE)
    return [at.getHours(), at.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
  }
  const daily = (on?: { time: string; text: string }) =>
    chat().act({ id, sequence: 0, decision: 'daily', ...(on && { on }) }, () => true)
  const schedule = (minutes = 30, reason = 'Migration ansehen') => agent.schedule({ ...mine, minutes, reason })
  return {
    ...made,
    daily,
    schedule,
    timeIn,
    /** Eine Wiedervorlage, der der Mensch zustimmt; gefragt wird nur in einem Lauf. */
    async scheduled(minutes = 30) {
      await made.send('Los')
      const done = schedule(minutes)
      await decide('approve')
      expect(await done).toHaveProperty('value')
      await finish()
      made.start.mockClear()
      return () => made.start.mock.calls.map(([{ prompt }]) => prompt)
    },
    read: async () => (await chat().read(id))!
  }
}

describe('Die nächste Uhrzeit', () => {
  const at = (iso: string) => new Date(iso).getTime()

  it.each([
    ['heute noch', '08:00', '2026-12-26T05:00:00Z', '2026-12-26T07:00:00Z'],
    ['sonst morgen', '08:00', '2026-12-26T07:00:00Z', '2026-12-27T07:00:00Z'],
    ['nach der Umstellung auf Sommerzeit zur selben Uhrzeit', '08:00', '2027-03-27T07:00:00Z', '2027-03-28T06:00:00Z'],
    ['nach der Umstellung auf Winterzeit zur selben Uhrzeit', '08:00', '2027-10-30T06:00:00Z', '2027-10-31T07:00:00Z'],
    ['eine Stunde später, wenn es sie an dem Tag nicht gibt', '02:30', '2027-03-27T01:30:00Z', '2027-03-28T01:30:00Z'],
    ['einmal, wenn es sie zweimal gibt', '02:30', '2027-10-31T00:30:00Z', '2027-11-01T01:30:00Z']
  ])('kommt %s', (_name, time, since, next) => {
    vi.stubEnv('TZ', 'Europe/Berlin')
    expect(nextDaily({ time, since: at(since) })).toBe(at(next))
  })
})

describe('Täglich', () => {
  it('weckt zur Uhrzeit mit dem Text des Menschen und am nächsten Tag wieder, ohne Erlaubnis des Agenten', async () => {
    const { daily, timeIn, pass, finish, start, read } = await timedChat()
    start.mockClear()
    const on = { time: timeIn(60), text: 'Plane den Tag.' }
    expect(await daily(on)).toEqual({ value: true })
    expect((await read()).daily).toEqual(on)
    expect(await read()).not.toHaveProperty('events')
    await pass(58 * MINUTE)
    expect(start).not.toHaveBeenCalled()
    await pass(3 * MINUTE)
    expect(start.mock.calls.map(([{ prompt }]) => prompt)).toEqual(['Plane den Tag.'])
    await finish()
    await pass(DAY - 5 * MINUTE)
    expect(start).toHaveBeenCalledTimes(1)
    await pass(6 * MINUTE)
    expect(start).toHaveBeenCalledTimes(2)
  })

  it('holt nach, was bei beendeter App oder im Ruhezustand fällig war, genau einmal', async () => {
    const { daily, timeIn, pass, finish, start, shares } = await timedChat()
    start.mockClear()
    await daily({ time: timeIn(60), text: 'Plane den Tag.' })
    await shares.change({ enabled: false })
    await pass(3 * DAY)
    expect(start).not.toHaveBeenCalled()
    await shares.change({ enabled: true })
    await pass()
    expect(start).toHaveBeenCalledTimes(1)
    await finish()
    await shares.change({ enabled: false })
    await shares.change({ enabled: true })
    await pass(10 * MINUTE)
    expect(start).toHaveBeenCalledTimes(1)
  })

  it('merkt nach dem Ruhezustand binnen einer Minute, dass es Zeit ist', async () => {
    const { daily, timeIn, clock, start } = await timedChat()
    await daily({ time: timeIn(600), text: 'Plane den Tag.' })
    start.mockClear()
    // Die Uhr geht weiter, die Zeitgeber standen still.
    clock.advance(DAY)
    await vi.advanceTimersByTimeAsync(MINUTE + 1_000)
    expect(start).toHaveBeenCalledTimes(1)
  })

  it('endet, wenn der Mensch sie abschaltet', async () => {
    const { daily, timeIn, pass, start, read, wakes, mine } = await timedChat()
    await daily({ time: timeIn(60), text: 'Plane den Tag.' })
    await daily()
    expect(await read()).not.toHaveProperty('daily')
    expect(wakes.of(mine.session)?.daily).toBeUndefined()
    start.mockClear()
    await pass(2 * DAY)
    expect(start).not.toHaveBeenCalled()
  })

  it('hält kein Update auf', async () => {
    const shared = vi.fn()
    const { daily, timeIn } = await timedChat({ shared })
    await daily({ time: timeIn(60), text: 'Plane den Tag.' })
    expect(shared.mock.lastCall![0]().messageWaits()).toBe(false)
  })
})

describe('Wiedervorlage', () => {
  it('fragt mit Dauer und Grund und legt ohne ein Ja nichts vor', async () => {
    const { schedule, send, asked, decide, agent, mine } = await timedChat()
    await send('Los')
    const refused = schedule(30, 'Migration\n  ansehen')
    const subject = 'Diesen Chat in 30 Minuten wecken?\n„Migration ansehen“'
    await vi.waitFor(() => expect(asked()).toMatchObject([{ kind: 'events', subject }]))
    await decide('deny')
    expect(await refused).toEqual({ reason: 'declined' })
    expect(await schedule()).toEqual({ reason: 'declined' })
    expect(agent.scheduled(mine)).toEqual({ value: { allowed: false } })
  })

  it('gilt mit der Erlaubnis für Abos ohne neue Frage und umgekehrt; entzogen lehnt sie ab', async () => {
    const { schedule, subscribe, scheduled, manage, asked } = await timedChat()
    await scheduled()
    expect(await subscribe(on372)).toHaveProperty('value')
    expect(asked()).toEqual([])
    await manage('forbid')
    expect(await schedule()).toEqual({ reason: 'not-allowed' })
    expect(asked()).toEqual([])
  })

  it('weckt einmal mit dem Grund und lässt danach eine neue zu', async () => {
    const { scheduled, schedule, pass, finish, read, agent, mine } = await timedChat()
    const prompts = await scheduled()
    expect(agent.scheduled(mine)).toMatchObject({
      value: { allowed: true, scheduled: { reason: 'Migration ansehen' } }
    })
    expect((await read()).events?.again).toMatchObject({ reason: 'Migration ansehen' })
    await pass(28 * MINUTE)
    expect(prompts()).toEqual([])
    await pass(3 * MINUTE)
    expect(prompts()).toHaveLength(1)
    expect(prompts()[0]).toContain('"Migration ansehen"')
    expect((await read()).events).not.toHaveProperty('again')
    await finish()
    await pass(2 * DAY)
    expect(prompts()).toHaveLength(1)
    expect(await schedule()).toHaveProperty('value')
  })

  it('nennt jede Grenze: zu früh, zu spät, schon eine offen, kein eigener Chat', async () => {
    const { schedule, scheduled, agent, mine } = await timedChat()
    expect(await schedule(4)).toEqual({ reason: 'too-soon' })
    expect(await schedule(24 * 60 + 1)).toEqual({ reason: 'too-late' })
    await scheduled()
    expect(await schedule()).toEqual({ reason: 'already-scheduled' })
    const other = { environment: root, session: sid('fremd') }
    expect(await agent.schedule({ ...other, minutes: 30, reason: 'x' })).toEqual({ reason: 'no-own-chat' })
    expect(agent.scheduled(other)).toEqual({ reason: 'no-own-chat' })
    expect(agent.unschedule(other)).toEqual({ reason: 'no-own-chat' })
    expect(agent.unschedule(mine)).toEqual({ value: { ended: true } })
    expect(agent.unschedule(mine)).toEqual({ value: { ended: false } })
  })

  it('löscht der Mensch am Handy, ohne die Abos zu beenden', async () => {
    const { scheduled, subscribe, manage, pass, read } = await timedChat()
    const prompts = await scheduled()
    await subscribe(on372)
    await manage('end', (await read()).events!.again!.id)
    expect((await read()).events).not.toHaveProperty('again')
    expect((await read()).events?.items).toHaveLength(1)
    await pass(DAY / 2)
    expect(prompts()).toEqual([])
  })

  it('kommt nach einem Neustart genau einmal nach', async () => {
    const { scheduled, shares, pass, finish } = await timedChat()
    const prompts = await scheduled()
    await shares.change({ enabled: false })
    await pass(DAY)
    await shares.change({ enabled: true })
    await pass()
    expect(prompts()).toHaveLength(1)
    await finish()
    await shares.change({ enabled: false })
    await shares.change({ enabled: true })
    await pass(10 * MINUTE)
    expect(prompts()).toHaveLength(1)
  })
})

it('teilt sich die Tagesgrenze mit den Abos; danach geht alles Fällige in einer Nachricht', async () => {
  const { daily, timeIn, pass, finish, read, start, scheduled, publish, subscribe } = await timedChat()
  await scheduled(10 * 60)
  await subscribe(on372)
  await daily({ time: timeIn(60), text: 'Plane den Tag.' })
  await pass(61 * MINUTE)
  await finish()
  for (let n = 1; n < MOST_A_DAY; n++) {
    publish(checks, { ...pull, result: 'passed' })
    await pass(APART_MS + 5_000)
    await finish()
  }
  expect(start).toHaveBeenCalledTimes(MOST_A_DAY)
  publish(checks, { ...pull, result: 'failed' })
  await pass(11 * 60 * MINUTE)
  expect(start).toHaveBeenCalledTimes(MOST_A_DAY)
  expect(await read()).toMatchObject({ daily: { halted: 'day' }, events: { halted: 'day' } })
  await pass(DAY / 2)
  expect(start).toHaveBeenCalledTimes(MOST_A_DAY + 1)
  const { prompt } = start.mock.lastCall![0]
  expect(prompt).toContain('Plane den Tag.')
  expect(prompt).toContain('Migration ansehen')
  expect(prompt).toContain('result "failed"')
})
