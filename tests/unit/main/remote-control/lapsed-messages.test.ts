/** Verfallene Nachrichten (remote-control/157): Freigabe aus und ein, Neustart, noch einmal senden, zurücknehmen. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { jsonHeldMessages } from '@src/main/adapters/app-data/held-messages'
import type { HeldMessages } from '@src/main/ports/held-messages'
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
    of: (session) => store.of(session),
    save: (session, messages) => store.save(session, messages)
  }
  const run = await running({ heldMessages })
  await run.send('Über den Neustart', undefined, request)
  store = jsonHeldMessages(appData)
  const after = await toggle(run)
  expect((await after.read()).lapsed).toEqual([{ id: request, text: 'Über den Neustart', why: 'restart' }])
  await after.send('Über den Neustart', request)
  run.report({ kind: 'completed' })
  await run.settle()
  expect(run.went()).toEqual(['Über den Neustart'])
  expect(jsonHeldMessages(appData).of(run.item.snapshot.sessionId)).toEqual([])
})

const image = 'data:image/png;base64,AA=='
function alone(messages: Parameters<HeldMessages['save']>[1], paired: string[] = [], history: string[] = []) {
  const { appData } = memoryAppData()
  jsonHeldMessages(appData).save('chat', messages)
  const item = {
    snapshot: { sessionId: 'chat' },
    entry: { conversation: { history: history.map((commandId) => ({ commandId })) } }
  } as unknown as NativeItem
  const store = jsonHeldMessages(appData)
  return { item, store, lapsed: lapsedMessages({ store, isPaired: (id) => paired.includes(id) }) }
}
const message = { request, id: 'auftrag', text: 'Hallo' }

it('sagt, wenn offen ist, ob sie ankam, und wenn ihre Anhänge fehlen; was im Verlauf steht, kam an', () => {
  const attached = { images: [image] }
  const { item, lapsed } = alone([{ ...message, unclear: true, images: 1, attached }])
  expect(lapsed.viewOf(item)).toEqual({
    lapsed: [{ id: request, text: 'Hallo', images: 1, why: 'unclear', bare: true }]
  })
  const arrived = alone([message], [], ['auftrag'])
  expect(arrived.lapsed.viewOf(arrived.item)).toEqual({})
  expect(arrived.store.of('chat')).toEqual([])
})

it('schickt die Anhänge von damals mit und behält sie, wenn es nicht ging', async () => {
  const { item, store, lapsed } = alone([])
  store.save('chat', [{ ...message, images: 1, attached: { images: [image] } }])
  const send = vi.fn(async () => ({ reason: 'busy' as const }))
  const order = { request, attached: undefined, sender: undefined }
  expect(await lapsed.resend(item, order, send)).toEqual({ reason: 'busy' })
  expect(send).toHaveBeenCalledWith({ images: [image] })
  expect(lapsed.has(item)).toBe(true)
  await lapsed.resend(item, order, async () => ({ value: true }))
  expect(lapsed.has(item)).toBe(false)
})

it('nimmt sie von zwei Geräten zugleich nur einmal an', async () => {
  const { item, lapsed } = alone([message])
  const send = vi.fn(async () => ({ value: true as const }))
  const order = { request, attached: undefined, sender: undefined }
  const answers = await Promise.all([lapsed.resend(item, order, send), lapsed.resend(item, order, send)])
  expect(answers).toEqual([{ value: true }, { reason: 'changed' }])
  expect(send).toHaveBeenCalledOnce()
})

it('überlässt sie am Server nur ihrem Gerät, bis dessen Kopplung endet', () => {
  const paired = ['a', 'b']
  const { item, lapsed } = alone([{ ...message, sender: 'a' }], paired)
  expect(lapsed.withdraw(item, request, 'b')).toEqual({ reason: 'changed' })
  paired.shift()
  expect(lapsed.withdraw(item, request, 'b')).toEqual({ value: true })
})

it('liest nur gültige Einträge', () => {
  const { appData } = memoryAppData({ 'held-messages.json': { a: [message, { text: 1 }], b: 'x' } })
  const store = jsonHeldMessages(appData)
  expect(store.of('a')).toEqual([{ ...message, restarted: true }])
  expect(store.of('b')).toEqual([])
})
