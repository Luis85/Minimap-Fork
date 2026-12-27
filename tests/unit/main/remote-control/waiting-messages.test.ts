/** Nachrichten, die auf das Ende des Laufs warten (remote-control/64): genau einmal, und nur nach einem Abschluss. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import type { RemoteSources } from '@src/main/remote-control/sources'
import { root, shared, startable } from './computer'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

/** Ein Chat, dessen Auftrag läuft, bei einem Anbieter, der im Lauf nichts annimmt. */
async function running(sources: Partial<RemoteSources> = {}) {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const begin = provider.start.bind(provider)
  const start = vi.spyOn(provider, 'start')
  const parts = await shared({ provider, sources })
  const opened = await parts.open()
  await opened.start()
  const { chat, sessions } = parts
  const id = (await chat.list())[0]!.id
  const found = sessions.find(root, opened.sessionId)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  const read = async () => (await chat.read(id))!
  const send = async (text: string, authorized = () => true, request?: string, sender?: string) =>
    chat.send(id, text, (await read()).sequence, authorized, undefined, undefined, request, sender)
  /** Der laufende Auftrag meldet etwas. */
  const report = (fields: object) => {
    const state = item.snapshot
    if (state.phase !== 'active') throw Error('kein Lauf')
    provider.report(state.sessionId, { runId: state.runId, ...fields })
  }
  const act = async (decision: 'go-on' | 'withdraw', message = '', sender?: string) => {
    const target = { id, sequence: 0 }
    return chat.act(
      decision === 'go-on' ? { ...target, decision } : { ...target, decision, message },
      () => true,
      sender
    )
  }
  const prompts = () => start.mock.calls.map(([{ prompt }]) => prompt)
  const settle = () => vi.advanceTimersByTimeAsync(10_000)
  const row = async () => (await chat.list()).find((one) => one.id === id)!
  return { ...parts, provider, begin, start, id, item, read, row, send, report, act, prompts, settle }
}
const texts = ({ waiting }: { waiting?: { messages: { text: string }[] } | undefined }) =>
  waiting?.messages.map(({ text }) => text)

it('hält Nachrichten im Lauf und schickt sie der Reihe nach, je eine nach einem Abschluss', async () => {
  const { send, read, report, prompts, settle } = await running()
  expect(await read()).toMatchObject({ writable: false, queues: true })
  expect(await send('Eins')).toEqual({ value: true })
  expect(await send('Zwei')).toEqual({ value: true })
  expect(texts(await read())).toEqual(['Eins', 'Zwei'])
  expect(prompts()).toHaveLength(1)
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Eins'])
  expect(await read()).toMatchObject({ status: 'running', waiting: { messages: [{ text: 'Zwei' }] } })
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Eins', 'Zwei'])
  report({ kind: 'completed' })
  await settle()
  expect(prompts()).toHaveLength(3)
  expect((await read()).waiting).toBeUndefined()
})

it('geht auch nach einem gescheiterten Werkzeug im Lauf ab', async () => {
  const { send, report, prompts, settle } = await running()
  await send('Eins')
  const tool = {
    actionId: 't',
    action: 'command',
    target: 'npm test',
    status: 'failed',
    exitCode: 1,
    provenance: 'provider'
  }
  report({ kind: 'tool', tool })
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Eins'])
})

it('pausiert nach einem Abbruch und geht erst mit „Fortsetzen“ weiter', async () => {
  const { send, read, report, prompts, settle, act } = await running()
  await send('Eins')
  report({ kind: 'interrupted' })
  await settle()
  expect(await read()).toMatchObject({
    status: 'needs-you',
    waiting: { paused: true, why: 'interrupted', messages: [{ text: 'Eins' }] }
  })
  expect(prompts()).toHaveLength(1)
  expect(await act('go-on')).toEqual({ value: true })
  await settle()
  expect(prompts().slice(1)).toEqual(['Eins'])
  expect(await act('go-on')).toEqual({ reason: 'changed' })
})

it('pausiert, wenn jemand im Lauf etwas ablehnt', async () => {
  const { send, read, report, prompts, settle } = await running()
  await send('Eins')
  const request = { requestId: 'q', actionId: 'a', subject: 'Weiter?' }
  report({ kind: 'requested', request: { ...request, kind: 'question' } })
  report({ kind: 'resolved', requestId: 'q', actionId: 'a', decision: 'deny' })
  report({ kind: 'completed' })
  await settle()
  expect(prompts()).toHaveLength(1)
  expect((await read()).waiting).toMatchObject({ paused: true, why: 'denied' })
})

it('lässt sich zurücknehmen, auch die erste von zweien', async () => {
  const { send, read, report, prompts, settle, act } = await running()
  await send('Eins')
  await send('Zwei')
  const [first] = (await read()).waiting!.messages
  expect(await act('withdraw', first!.id)).toEqual({ value: true })
  expect(await act('withdraw', first!.id)).toEqual({ reason: 'changed' })
  expect(texts(await read())).toEqual(['Zwei'])
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Zwei'])
})

it('verfällt mit dem Zugang des Geräts, die eines anderen geht trotzdem ab', async () => {
  const { send, report, prompts, settle } = await running()
  let paired = true
  await send('Entzogen', () => paired)
  await send('Bleibt')
  paired = false
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Bleibt'])
})

it('geht nach dem Ende der Freigabe nicht mehr ab', async () => {
  const { send, report, prompts, settle, shares } = await running()
  await send('Eins')
  await shares.change({ enabled: false })
  report({ kind: 'completed' })
  await settle()
  expect(prompts()).toHaveLength(1)
})

it('bleibt liegen, solange das Projekt zu ist', async () => {
  const { send, report, prompts, settle, windows, read, act } = await running()
  await send('Eins')
  const [a, b] = windows.splice(0, 2)
  report({ kind: 'completed' })
  await settle()
  expect(prompts()).toHaveLength(1)
  windows.unshift(a!, b!)
  expect((await read()).waiting?.paused).toBe(true)
  await act('go-on')
  await settle()
  expect(prompts().slice(1)).toEqual(['Eins'])
})

it('schickt nie von selbst noch einmal, wenn offen ist, ob sie ankam', async () => {
  const { send, report, prompts, settle, start, read } = await running()
  await send('Eins')
  start.mockRejectedValueOnce(new Error('Verbindung weg'))
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Eins'])
  expect((await read()).waiting).toMatchObject({ paused: true, unclear: true })
})

it('meldet dem offenen Chat, wenn etwas wartet, und nimmt höchstens zehn', async () => {
  const { chat, id, send } = await running()
  const changed = vi.fn()
  const watching = chat.watch(id, changed)
  await send('0')
  expect(changed).toHaveBeenCalled()
  for (let n = 1; n < 10; n++) expect(await send(String(n))).toEqual({ value: true })
  expect(await send('10')).toEqual({ reason: 'unsuited' })
  watching.dispose()
})

it('sagt der App, ob noch eine Nachricht wartet, auch eine pausierte (remote-control/121)', async () => {
  let share: () => { messageWaits(): boolean } | undefined = () => undefined
  const waits = () => share()?.messageWaits()
  const { send, report, settle, act, read } = await running({ shared: (current) => void (share = current) })
  expect(waits()).toBe(false)
  await send('Danach')
  expect(waits()).toBe(true)
  report({ kind: 'interrupted' })
  await settle()
  expect(waits()).toBe(true)
  await act('withdraw', (await read()).waiting!.messages[0]!.id)
  expect(waits()).toBe(false)
})

it('nennt eine Nachricht mit der Kennung ihres Auftrags, wartend wie im Verlauf, und nimmt sie nur einmal an', async () => {
  const { send, read, report, prompts, settle } = await running()
  const request = '00000000-0000-4000-8000-000000000207'
  expect(await send('Eins', undefined, request)).toEqual({ value: true })
  expect(await send('Eins', undefined, request)).toEqual({ value: true })
  expect((await read()).waiting?.messages.map(({ id }) => id)).toEqual([request])
  expect((await read()).history?.arrived).not.toContain(request)
  report({ kind: 'completed' })
  await settle()
  expect((await read()).waiting).toBeUndefined()
  expect((await read()).history?.arrived).toContain(request)
  expect(await send('Eins', undefined, request)).toEqual({ value: true })
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Eins'])
  expect(await send('Zwei', undefined, '00000000-0000-4000-8000-000000000208')).toEqual({ value: true })
  expect((await read()).history?.arrived?.at(-1)).toBe('00000000-0000-4000-8000-000000000208')
})

it('erkennt auch eine nachgereichte Nachricht im Verlauf', async () => {
  const { provider, send, read, report } = await running()
  const request = '00000000-0000-4000-8000-000000000207'
  let answer = (_: { value: true }): void => {}
  provider.steer = () => new Promise((resolve) => (answer = resolve))
  const sent = send('Und das', undefined, request)
  await vi.advanceTimersByTimeAsync(0)
  expect((await read()).history?.arrived).not.toContain(request)
  report({ kind: 'steered', text: 'Und das' })
  expect((await read()).history?.arrived).toContain(request)
  answer({ value: true })
  expect(await sent).toEqual({ value: true })
})

describe('eine neue Nachricht, während schon eine wartet (remote-control/244)', () => {
  it('setzt die pausierte fort und geht erst nach ihr ab', async () => {
    const { send, report, prompts, settle, read } = await running()
    await send('Eins')
    report({ kind: 'interrupted' })
    await settle()
    expect(await send('Zwei')).toEqual({ value: true })
    await settle()
    expect(prompts().slice(1)).toEqual(['Eins'])
    expect(texts(await read())).toEqual(['Zwei'])
    report({ kind: 'completed' })
    await settle()
    expect(prompts().slice(1)).toEqual(['Eins', 'Zwei'])
    expect((await read()).waiting).toBeUndefined()
  })

  it('stellt sich auch an, wenn der Lauf genau dann endet', async () => {
    const { chat, id, send, report, prompts, settle, read } = await running()
    await send('Eins')
    const { sequence } = await read()
    const late = chat.send(id, 'Zwei', sequence, () => true)
    report({ kind: 'completed' })
    // Nach dem Ende, aber noch mit dem Stand davor.
    const later = chat.send(id, 'Drei', sequence, () => true)
    expect(await Promise.all([late, later])).toEqual([{ value: true }, { value: true }])
    for (let runs = 0; runs < 3; runs++) {
      await settle()
      report({ kind: 'completed' })
    }
    await settle()
    expect(prompts().slice(1)).toEqual(['Eins', 'Zwei', 'Drei'])
  })

  it('geht auch als einzige nicht verloren, wenn der Lauf genau dann endet', async () => {
    const { send, report, prompts, settle } = await running()
    const sent = send('Eins')
    await vi.advanceTimersByTimeAsync(0)
    report({ kind: 'completed' })
    const answer = await sent
    await settle()
    // Entweder nahm der Rechner sie an, oder das Handy erfährt es und behält den Text.
    expect(prompts().slice(1)).toEqual('value' in answer ? ['Eins'] : [])
  })

  it('wartet hinter einer, bei der offen ist, ob sie ankam, bis der Nutzer entscheidet', async () => {
    const { send, report, prompts, settle, start, read, row, act } = await running()
    await send('Eins')
    start.mockResolvedValueOnce({ reason: 'unclear' })
    report({ kind: 'completed' })
    await settle()
    expect(await send('Zwei')).toEqual({ value: true })
    await settle()
    expect(prompts().slice(1)).toEqual(['Eins'])
    expect((await read()).waiting).toMatchObject({ unclear: true, messages: [{ text: 'Eins' }, { text: 'Zwei' }] })
    expect(await row()).toMatchObject({ status: 'needs-you', waits: 2 })
    await act('withdraw', (await read()).waiting!.messages[0]!.id)
    await settle()
    expect(prompts().slice(1)).toEqual(['Eins', 'Zwei'])
  })

  it('geht bei Doppeltipp, Neuladen und gleichzeitigem Fortsetzen genau einmal ab', async () => {
    const { send, report, prompts, settle, act } = await running()
    const eins = '00000000-0000-4000-8000-000000000001'
    const zwei = '00000000-0000-4000-8000-000000000002'
    await send('Eins', undefined, eins)
    report({ kind: 'interrupted' })
    await settle()
    await Promise.all([send('Zwei', undefined, zwei), act('go-on'), send('Zwei', undefined, zwei), act('go-on')])
    await settle()
    expect(await send('Eins', undefined, eins)).toEqual({ value: true })
    report({ kind: 'completed' })
    await settle()
    expect(await send('Eins', undefined, eins)).toEqual({ value: true })
    expect(await send('Zwei', undefined, zwei)).toEqual({ value: true })
    report({ kind: 'completed' })
    await settle()
    expect(prompts().slice(1)).toEqual(['Eins', 'Zwei'])
  })

  it('nimmt eine zurückgenommene unverändert wieder an', async () => {
    const { send, act, read } = await running()
    const request = '00000000-0000-4000-8000-000000000001'
    await send('Eins', undefined, request)
    await act('withdraw', request)
    expect((await read()).waiting).toBeUndefined()
    expect(await send('Eins', undefined, request)).toEqual({ value: true })
    expect(texts(await read())).toEqual(['Eins'])
  })
})

describe('Status mit wartender Nachricht (remote-control/245)', () => {
  it('bleibt zwischen zwei Läufen „Arbeitet“, in der Zeile wie im Chat', async () => {
    const { send, report, settle, read, row, start, begin } = await running()
    await send('Eins')
    let go = (): void => {}
    start.mockImplementationOnce(async (...input) => {
      await new Promise<void>((resolve) => (go = resolve))
      return begin(...input)
    })
    report({ kind: 'completed' })
    // Der nächste Lauf beginnt noch nicht.
    expect(await read()).toMatchObject({ status: 'running' })
    expect(await row()).toMatchObject({ status: 'running' })
    await vi.advanceTimersByTimeAsync(0)
    go()
    await settle()
    expect((await read()).status).toBe('running')
    report({ kind: 'completed' })
    await settle()
    expect((await read()).status).toBe('free')
    expect(await row()).toMatchObject({ status: 'free' })
    expect(await row()).not.toHaveProperty('waits')
  })

  it('heißt „Braucht dich“, wenn sie festhängt, und stimmt nach dem Zurücknehmen sofort wieder', async () => {
    const { chat, send, report, settle, read, row, act } = await running()
    const listed = vi.fn()
    const watching = chat.watch('', listed)
    await send('Eins')
    expect(listed).toHaveBeenCalled()
    expect(await row()).toMatchObject({ status: 'running', waits: 1 })
    report({ kind: 'interrupted' })
    await settle()
    expect(await row()).toMatchObject({ status: 'needs-you', waits: 1 })
    // Zu tun gibt es nichts Laufendes: Senden geht, Unterbrechen nicht.
    const view = await read()
    expect(view).toMatchObject({ status: 'needs-you', writable: true })
    expect(view).not.toHaveProperty('runId')
    listed.mockClear()
    await act('withdraw', view.waiting!.messages[0]!.id)
    expect(listed).toHaveBeenCalled()
    expect(await read()).toMatchObject({ status: 'free' })
    expect(await row()).toMatchObject({ status: 'free' })
    watching.dispose()
  })
})

it('gehört am Server dem Gerät, das sie schickte: Ein anderes nimmt sie nicht zurück und setzt sie nicht fort', async () => {
  const { send, read, report, act, prompts, settle } = await running()
  const [mine, theirs] = ['handy', 'tablet']
  const request = crypto.randomUUID()
  expect(await send('Eins', undefined, request, mine)).toEqual({ value: true })
  // Dieselbe Kennung noch einmal macht das andere Gerät nicht zum Besitzer.
  expect(await send('Eins', undefined, request, theirs)).toEqual({ value: true })
  const { id: message } = (await read()).waiting!.messages[0]!
  expect(await act('withdraw', message, theirs)).toEqual({ reason: 'changed' })
  report({ kind: 'interrupted' })
  await settle()
  expect(await act('go-on', '', theirs)).toEqual({ reason: 'changed' })
  expect(texts(await read())).toEqual(['Eins'])
  expect(prompts()).toHaveLength(1)
  expect(await act('go-on', '', mine)).toEqual({ value: true })
  await settle()
  expect(prompts().slice(1)).toEqual(['Eins'])
})
