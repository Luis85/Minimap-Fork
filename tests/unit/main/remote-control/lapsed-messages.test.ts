/** Verfallene Nachrichten (remote-control/157): Freigabe aus und ein, Neustart, noch einmal senden, zurücknehmen. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { jsonHeldMessages } from '@src/main/adapters/app-data/held-messages'
import type { HeldMessage, HeldMessages } from '@src/main/ports/held-messages'
import type { NativeItem } from '@src/main/device-sessions/sources'
import { lapsedMessages } from '@src/main/device-sessions/lapsed-messages'
import { memoryAppData } from '@tests/fakes/app-data'
import { directDevice } from '../adapters/remote-control/paired-device'
import { running } from './waiting-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const request = crypto.randomUUID()
type Run = Awaited<ReturnType<typeof running>>
/** Schaltet die Freigabe aus und wieder ein; danach spricht das Gerät mit der neuen. */
async function toggle({ shares, host, stock }: Run) {
  await shares.change({ enabled: false })
  await shares.change({ enabled: true })
  const chat = await directDevice(host.mock.calls.at(-1)![0], stock)
  const { id } = (await chat.list())[0]!
  const read = async () => (await chat.read(id))!
  return {
    chat,
    read,
    row: async () => (await chat.list()).find((one) => one.id === id)!,
    send: async (text: string, as: string) => chat.send(id, text, (await read()).sequence, () => true, undefined, as),
    withdraw: (message: string) => chat.act({ id, sequence: 0, decision: 'withdraw', message }, () => true)
  }
}
async function lapsedOne(sources?: Parameters<typeof running>[0]) {
  const run = await running(sources)
  await run.send('Vergiss mich nicht', undefined, request)
  return { run, after: await toggle(run) }
}

it('zeigt sie mit Grund, auch in der Übersicht, und schickt sie nie von selbst', async () => {
  const { run, after } = await lapsedOne()
  expect((await after.read()).lapsed).toEqual([{ id: request, text: 'Vergiss mich nicht', why: 'off' }])
  expect(await after.read()).not.toHaveProperty('waiting')
  run.report({ kind: 'completed' })
  await vi.advanceTimersByTimeAsync(3_600_000)
  expect(run.went()).toEqual([])
  expect(await after.row()).toMatchObject({ status: 'needs-you', lapsed: 1 })
  expect((await after.read()).lapsed).toHaveLength(1)
})

it.each(['während ein Auftrag läuft', 'wenn der Chat frei ist'])('sendet sie genau einmal erneut, %s', async (when) => {
  const { run, after } = await lapsedOne()
  const free = when.startsWith('wenn')
  if (free) run.report({ kind: 'completed' })
  await run.settle()
  const answers = await Promise.all([1, 2].map(() => after.send('Vergiss mich nicht', request)))
  expect(answers.filter((answer) => 'value' in answer).length).toBeGreaterThan(0)
  expect(await after.read()).not.toHaveProperty('lapsed')
  if (!free) run.report({ kind: 'completed' })
  await run.settle()
  // Die Antwort kam nicht an, das Handy schickt dieselbe noch einmal.
  await after.send('Vergiss mich nicht', request)
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.went()).toEqual(['Vergiss mich nicht'])
  expect(await after.row()).not.toHaveProperty('lapsed')
})

it('nimmt sie einmal zurück; danach bleibt nichts davon', async () => {
  const { run, after } = await lapsedOne()
  expect(await after.withdraw(request)).toEqual({ value: true })
  expect(await after.withdraw(request)).toEqual({ reason: 'changed' })
  expect(await after.read()).not.toHaveProperty('lapsed')
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.went()).toEqual([])
  expect(await (await toggle(run)).read()).not.toHaveProperty('lapsed')
})

it('merkt sich keine, die ordentlich abging', async () => {
  const run = await running()
  await run.send('Eins')
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.went()).toEqual(['Eins'])
  expect(await (await toggle(run)).read()).not.toHaveProperty('lapsed')
})

it('kennt sie nach einem Neustart der App noch, mit eigenem Grund', async () => {
  const { appData } = memoryAppData()
  let store = jsonHeldMessages(appData)
  const heldMessages: HeldMessages = {
    sessions: () => store.sessions(),
    of: (session) => store.of(session),
    save: (session, messages) => store.save(session, messages)
  }
  const run = await running({ heldMessages })
  await run.send('Über den Neustart', undefined, request)
  await run.shares.change({ enabled: false })
  store = jsonHeldMessages(appData)
  const after = await toggle(run)
  expect((await after.read()).lapsed).toEqual([{ id: request, text: 'Über den Neustart', why: 'restart' }])
  await after.send('Über den Neustart', request)
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.went()).toEqual(['Über den Neustart'])
  expect(JSON.stringify(appData.read('held-messages.json'))).not.toContain('Über den Neustart')
})

const image = 'data:image/png;base64,AA=='
const message: HeldMessage = { request, id: 'auftrag', text: 'Hallo' }
/** Ein Chat mit gemerkten Nachrichten; `turns`: seine Aufträge und ob sie begannen. */
function alone(messages: readonly HeldMessage[], turns: Record<string, boolean> = {}) {
  const store = jsonHeldMessages(memoryAppData().appData)
  store.save('chat', messages)
  const history = Object.entries(turns).map(([commandId, begun]) => ({
    commandId,
    events: begun ? [{ kind: 'started' }] : []
  }))
  const item = { snapshot: { sessionId: 'chat' }, entry: { conversation: { history } } } as unknown as NativeItem
  return { item, history, store, lapsed: lapsedMessages(store) }
}
const order = { request, attached: undefined, sender: undefined }
const taken = async () => ({ value: true as const })

it('sagt, wenn offen ist, ob sie ankam, und wenn ihre Anhänge fehlen', () => {
  const { item, lapsed } = alone([{ ...message, unclear: true, images: 1 }])
  expect(lapsed.viewOf(item)).toEqual({
    lapsed: [{ id: request, text: 'Hallo', images: 1, why: 'unclear', bare: true }]
  })
})

it('gilt als angekommen, sobald ihr Auftrag begann; steht er nur da, bleibt sie', () => {
  const begun = alone([message], { auftrag: true })
  expect(begun.lapsed.viewOf(begun.item)).toEqual({})
  expect(begun.store.of('chat')).toEqual([])
  const open = alone([message], { auftrag: false })
  expect(open.lapsed.has(open.item)).toBe(true)
})

it('geht als neuer Auftrag mit den Anhängen von damals und bleibt, wenn es nicht ging', async () => {
  const { item, lapsed } = alone([{ ...message, images: 1, attached: { images: [image] } }])
  const send = vi.fn(async (_id: string, _attached: unknown) => ({ reason: 'busy' as const }))
  expect(await lapsed.resend(item, order, send)).toEqual({ reason: 'busy' })
  expect(send).toHaveBeenCalledWith(expect.not.stringMatching(request), { images: [image] })
  expect(lapsed.viewOf(item).lapsed).toMatchObject([{ why: 'off' }])
  await lapsed.resend(item, order, taken)
  expect(lapsed.has(item)).toBe(false)
})

it('ist unklar, wenn das erneute Senden eine Spur ohne Beginn hinterließ', async () => {
  const { item, history, lapsed } = alone([message])
  await lapsed.resend(item, order, async (commandId) => {
    history.push({ commandId, events: [] })
    return { reason: 'failed' }
  })
  expect(lapsed.viewOf(item).lapsed).toMatchObject([{ id: request, why: 'unclear' }])
})

it('nimmt sie von zwei Geräten zugleich nur einmal an, auch über zwei Freigaben, und danach nicht mehr', async () => {
  const { item, store, lapsed } = alone([message])
  const send = vi.fn(taken)
  const other = lapsedMessages(store)
  expect(await Promise.all([lapsed.resend(item, order, send), other.resend(item, order, send)])).toEqual([
    { value: true },
    { reason: 'changed' }
  ])
  expect(await other.resend(item, order, send)).toEqual({ value: true })
  expect(send).toHaveBeenCalledOnce()
  // Vom Text bleibt nichts.
  expect(JSON.stringify(store.of('chat'))).not.toContain('Hallo')
})

it('zeigt eine, die in einer anderen Freigabe noch wartet, nicht als verfallen', () => {
  const { item, store, lapsed } = alone([])
  lapsed.hold(item, message)
  const other = lapsedMessages(store)
  expect(other.has(item)).toBe(false)
  lapsed.expire(item, request)
  expect(other.has(item)).toBe(true)
})

it('überlässt sie am Server nur dem Gerät, das sie schickte', () => {
  const { item, lapsed } = alone([{ ...message, device: 'a' }])
  expect(lapsed.withdraw(item, request, 'b')).toEqual({ reason: 'changed' })
  expect(lapsed.withdraw(item, request, 'a')).toEqual({ value: true })
})

it('liest nur gültige Einträge', () => {
  const { appData } = memoryAppData({ 'held-messages.json': { a: [message, { text: 1 }], b: 'x' } })
  const store = jsonHeldMessages(appData)
  expect(store.of('a')).toEqual([{ ...message, restarted: true }])
  expect(store.sessions()).toEqual(['a'])
})
