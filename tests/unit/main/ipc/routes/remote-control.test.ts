import { it, expect, vi } from 'vitest'
import type { RemoteChat, RemoteControl } from '@src/main/ports/remote-control'
import { native } from '@src/shared/contract/native'
import { setup } from './native-harness'

async function share(mode: 'complete' | 'question' | 'wait' = 'complete') {
  const dispose = vi.fn()
  const invite = vi.fn()
  const manage = vi.fn(async () => {})
  const host = vi.fn(async (_chat: RemoteChat) => ({
    url: 'https://example.test',
    code: 'test',
    remembered: () => false,
    forget: async () => {},
    dispose,
    invite,
    manage
  }))
  const { a, b, other, open, call, send, windows, provider } = setup(
    mode,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    host
  )
  const draft = await open()
  const { sessionId } = draft
  await call(native.snapshot, sessionId, a)
  await call(native.start, draft, a)
  expect(await call(native.remote, { enabled: true }, b)).toHaveProperty('code', 'test')
  const chat = host.mock.calls[0]![0]
  const rows = await chat.list()
  expect(rows).toHaveLength(1)
  const id = rows[0]!.id
  return {
    chat,
    invite,
    manage,
    provider,
    id,
    dispose,
    windows,
    open,
    call,
    a,
    b,
    other,
    stop: () => call(native.remote, { enabled: false }, other),
    leave: () => send(native.unsubscribe, sessionId, a)
  }
}
it('schaltet einmal frei und trennt Nachrichten auch bei gleichem Stand', async () => {
  const { chat, id, dispose, stop, open, leave, call, a } = await share()
  const first = await chat.read(id)
  expect(first?.turns).toEqual([{ prompt: 'Test', answer: 'Hallo' }])
  leave()
  const second = await open()
  await call(native.start, { ...second, prompt: 'Zwei' }, a)
  const rows = await chat.list()
  expect(rows).toHaveLength(2)
  const other = rows.find((row) => row.id !== id)!
  const sequence = first!.sequence
  expect(await Promise.all([chat.send(id, 'Weiter', sequence), chat.send(id, 'Doppelt', sequence)])).toEqual([
    true,
    false
  ])
  expect((await chat.read(id))?.turns.at(-1)?.prompt).toBe('Weiter')
  expect((await chat.read(other.id))?.turns.at(-1)?.prompt).toBe('Zwei')
  expect(await chat.send('fremd', 'Nein', 0)).toBe(false)
  await stop()
  expect(dispose).toHaveBeenCalledOnce()
  expect(await chat.read(id)).toBeUndefined()
})
it('sperrt geschlossene Projekte sofort, zeigt sie nur noch lesbar und lässt Rückfragen am Rechner', async () => {
  const { chat, id, windows, leave } = await share('question')
  leave()
  const state = await chat.read(id)
  expect(state).toMatchObject({ status: 'needs-you', writable: false })
  expect(await chat.send(id, 'Weiter', state!.sequence)).toBe(false)
  windows.splice(0, 2)
  expect(await chat.send(id, 'Weiter', state!.sequence)).toBe(false)
  const closed = await chat.read(id)
  expect(closed).toMatchObject({ status: 'needs-you', writable: false, closed: true })
  expect(closed?.requests).toBeUndefined()
  expect(closed?.runId).toBeUndefined()
  expect(await chat.list()).toMatchObject([{ id, closed: true, status: 'needs-you' }])
})

it('reicht eine Nachricht an den laufenden Auftrag weiter, ohne ihn neu zu starten', async () => {
  const { chat, id, provider } = await share('wait')
  const steer = vi.fn(async () => ({ value: true as const }))
  provider.steer = steer
  const state = await chat.read(id)
  expect(state).toMatchObject({ status: 'running', writable: true })
  expect(await chat.send(id, 'Zusatz', state!.sequence)).toBe(true)
  expect(steer).toHaveBeenCalledWith(expect.objectContaining({ text: 'Zusatz' }))
})

it('bindet Antworten an Gerät, Lauf, Anfrage und Aktion und meldet den Abschluss', async () => {
  const { chat, id } = await share('question')
  const state = await chat.read(id)
  const request = state!.requests![0]!
  const { requestId, actionId, runId } = request
  const answer = { id, requestId, actionId, runId, sequence: state!.sequence, decision: 'reply' as const, text: 'Ja' }
  const changed = vi.fn()
  const watch = chat.watch!(id, changed)
  try {
    expect(await chat.act!(answer, () => false)).toBe(false)
    expect(await chat.act!({ ...answer, actionId: 'anders' }, () => true)).toBe(false)
    expect(await chat.act!({ ...answer, decision: 'approve' }, () => true)).toBe(false)
    expect(await chat.act!(answer, () => true)).toBe(true)
    expect(changed).toHaveBeenCalled()
    expect(await chat.act!(answer, () => true)).toBe(false)
  } finally {
    watch.dispose()
  }
})

it('verwaltet Geräte und liest auch einen neuen Chat ohne bisherigen Auftrag', async () => {
  const { chat, a, call, open, invite, manage, id } = await share()
  const device = crypto.randomUUID()
  await call(native.remote, { enabled: true, invite: true }, a)
  await call(native.remote, { enabled: true, device, control: true }, a)
  expect(invite).toHaveBeenCalledOnce()
  expect(manage).toHaveBeenLastCalledWith(device, { control: true })
  await call(native.remote, { enabled: true, device, start: false }, a)
  expect(manage).toHaveBeenLastCalledWith(device, { start: false })
  await call(native.remote, { enabled: true, device }, a)
  expect(manage).toHaveBeenLastCalledWith(device, undefined)
  await open()
  const fresh = (await chat.list()).find((row) => row.id !== id)!
  expect(await chat.read(fresh.id)).toMatchObject({ status: 'free', turns: [] })
})

it('beobachtet die Sessions von der Freigabe bis zu ihrem Ende, auch wenn sie nicht gelingt', async () => {
  const dispose = vi.fn()
  const share = { url: 'https://example.test', code: 'test', remembered: () => false, forget: async () => {}, dispose }
  const host = vi.fn<RemoteControl>(async () => share)
  const { a, call, sources } = setup(
    'complete',
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    host
  )
  const ended = vi.fn()
  const keepWatching = vi.fn(() => ({ dispose: ended }))
  sources.list.keepWatching = keepWatching
  await call(native.remote, { enabled: true, inspect: true }, a)
  expect(keepWatching).not.toHaveBeenCalled()
  await call(native.remote, { enabled: true }, a)
  await call(native.remote, { enabled: true }, a)
  expect(keepWatching).toHaveBeenCalledOnce()
  expect(ended).not.toHaveBeenCalled()
  await call(native.remote, { enabled: false }, a)
  expect(ended).toHaveBeenCalledOnce()
  host.mockResolvedValueOnce({ reason: 'unavailable' })
  await call(native.remote, { enabled: true }, a)
  expect(keepWatching).toHaveBeenCalledTimes(2)
  expect(ended).toHaveBeenCalledTimes(2)
})
