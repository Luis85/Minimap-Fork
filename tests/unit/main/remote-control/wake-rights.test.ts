/**
 * Uhrzeit und Abos wecken einen Chat, der ohne Rückfrage handelt, nur mit dem Recht des Geräts, das sie erlaubte
 * (remote-control/368), auch wenn die Freigabe vom Terminal kommt. Für die Datei: `order-right.test.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checks, plan, pull, wokenChat } from './woken-chat'

const MINUTE = 60_000
beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

/** Ein ruhender Chat mit „Alles erlauben“; `control` gibt und entzieht das Recht des Geräts. */
async function chat(place: 'App' | 'Server') {
  const made = await wokenChat()
  const { shares, stock, item, id } = made
  if (place === 'Server') {
    await shares.join('terminal')
    await shares.change({ enabled: false })
    await shares.join('terminal')
  }
  const device = stock.devices.list().at(-1)!.id
  const control = async (on: boolean) =>
    expect(await stock.devices.setRights(device, { control: on })).not.toHaveProperty('reason')
  await control(true)
  return { ...made, control, bold: () => item().allowAll(true), read: async () => (await made.chat().read(id))! }
}

describe.each(['App', 'Server'] as const)('Freigabe von: %s', (place) => {
  it('die Uhrzeit wartet sichtbar, bis das Gerät das Recht wieder hat', async () => {
    const { chat: phone, clock, id, bold, control, finish, pass, prompts, read } = await chat(place)
    await finish()
    const at = new Date(clock.now() + 10 * MINUTE)
    const time = [at.getHours(), at.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
    const on = { time, text: 'Guten Morgen' }
    expect(await phone().act({ id, sequence: 0, decision: 'daily', on }, () => true)).toEqual({ value: true })
    bold()
    await control(false)
    await pass(11 * MINUTE)
    expect(prompts()).toEqual([])
    expect((await read()).daily).toMatchObject({ time, halted: 'right' })
    await control(true)
    await pass()
    expect(prompts()).toHaveLength(1)
  })

  it('ein Abo wartet sichtbar und behält, was geschah', async () => {
    const { asked, bold, chat: phone, control, finish, id, pass, prompts, publish, subscribe, view } = await chat(place)
    const done = subscribe({ event: checks })
    await vi.waitFor(() => expect(asked()).toHaveLength(1))
    // Das Handy sagt Ja, nicht der Mensch am Rechner.
    const { requestId, actionId, snapshot } = asked()[0]!
    const yes = { decision: 'approve' as const, requestId, actionId, runId: snapshot.runId }
    const { sequence } = (await phone().read(id))!
    expect(await phone().act({ id, sequence, ...yes }, () => true)).toEqual({ value: true })
    expect(await done).toHaveProperty('value')
    await finish()
    bold()
    await control(false)
    publish(checks, { ...pull, outcome: 'passed' })
    await pass()
    expect(prompts()).toEqual([])
    expect(await view()).toMatchObject({ halted: 'right' })
    await control(true)
    await pass()
    expect(prompts()).toHaveLength(1)
  })
})

it('weckt nicht mehr für ein entferntes Gerät, auch ohne gemerkte Erlaubnis', async () => {
  const { chat: phone, id, finish, pass, prompts, stock, write } = await chat('App')
  await finish()
  const on = { file: plan, text: 'Der Plan ist neu.' }
  expect(await phone().act({ id, sequence: 0, decision: 'wake', on }, () => true)).toEqual({ value: true })
  write('zwei')
  await pass()
  expect(prompts()).toHaveLength(1)
  await finish()
  await stock.devices.revoke(stock.devices.list().at(-1)!.id)
  write('drei')
  await pass()
  expect(prompts()).toHaveLength(1)
})

it('schickt nicht mehr ab, was jemand zurücknimmt, während es hinausgeht', async () => {
  const { subscribed, finish, publish, pass, prompts, manage, wakes, view } = await wokenChat()
  await subscribed({ event: checks })
  await finish()
  const save = wakes.save.bind(wakes)
  let isTaken = false
  let refused: ReturnType<typeof manage> | undefined
  // Vorgemerkt ist es schon, übergeben noch nicht: In dieser Zeit kommt das Nein.
  vi.spyOn(wakes, 'save').mockImplementation((session, wake) => {
    const saved = save(session, wake)
    if (!wake?.events?.sent || isTaken) return saved
    isTaken = true
    refused = manage('forbid')
    return saved
  })
  publish(checks, { ...pull, outcome: 'passed' })
  await pass()
  expect(await refused).toEqual({ value: true })
  await pass()
  expect(prompts()).toEqual([])
  expect(await view()).toMatchObject({ allowed: false })
})
