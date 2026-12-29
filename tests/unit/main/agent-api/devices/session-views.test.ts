/** Rechte am Gerätetor, bevor ein Adapter die Antwort oder einen Rahmen sehen kann (agenten-zugriff/53). */
import { afterEach, expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { deviceSessionHandlers, deviceSessionOperations } from '@src/main/agent-api/devices/session-views'
import type { RemoteView } from '@src/shared/remote'
import { U } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

afterEach(() => vi.useRealTimers())

const pending = [
  { requestId: 'q', actionId: 'a', runId: 'run', kind: 'question' as const, subject: 'Weiter?', canApprove: true }
]
const rights = [
  { control: false, start: false },
  { control: true, start: false },
  { control: false, start: true },
  { control: true, start: true }
]

function setup({ control, start }: (typeof rights)[number]) {
  const members = new Set<() => void>()
  const listeners = new Map<string, () => void>()
  const source: RemoteView = {
    sequence: 1,
    status: 'running',
    writable: false,
    requests: pending,
    runId: 'run',
    continueIn: 'project',
    control: true
  }
  const row = {
    id: 's',
    kind: 'native' as const,
    title: 'Session',
    project: 'Projekt',
    provider: 'Anbieter',
    status: 'running' as const
  }
  // Auch eine zu breite Antwort der Quelle darf im Tor keine Felder ergänzen.
  const extras = { requests: pending, runId: 'run', continueIn: 'project', control: true, path: '/privat' }
  const sessions = {
    list: vi.fn(async () => [{ ...row, ...extras }]),
    read: vi.fn(async () => source),
    earlier: vi.fn(async (_id: string, _before: number) => ({ from: 0, entries: [], ...extras })),
    watch(id: string, changed: () => void) {
      listeners.set(id, changed)
      return {
        dispose() {
          listeners.delete(id)
        }
      }
    }
  }
  const check = vi.fn()
  const gate = createAgentApiGate({
    devices: {
      recognize: () => ({ id: 'Gerät', control, start }),
      onChange(listener) {
        members.add(listener)
        return () => members.delete(listener)
      }
    },
    operations: deviceSessionOperations,
    handlers: deviceSessionHandlers,
    access: { check, peek: check, onChange: () => ({ dispose: vi.fn() }) }
  })
  const allowed = vi.fn(async () => true)
  const terminal = vi.fn(() => false)
  const device = gate.forDevice('paired', {
    isTerminal: terminal,
    allowed,
    session: (id) => (id === 's' ? U : undefined),
    hasWindow: () => false,
    project: () => undefined,
    sessions
  })
  async function follow(id: string) {
    const result = await device.subscribe(id ? 'sessions.timeline' : 'sessions.watch', id ? { session: id } : {})
    if ('reason' in result) throw new Error(result.reason)
    return result[Symbol.asyncIterator]()
  }
  return {
    terminal,
    allowed,
    device,
    follow,
    listeners,
    sessions,
    check,
    source,
    row,
    withdraw() {
      control = false
      for (const listener of members) listener()
    }
  }
}

it.each(rights)('zeigt je Recht dieselben Felder in Antworten und beiden Strömen ohne Fenster (%j)', async (rights) => {
  const { control, start } = rights
  const { device, follow, listeners, sessions, check, source, row } = setup(rights)
  const expected = {
    sequence: 1,
    status: 'running',
    writable: false,
    control,
    ...(control && { requests: pending }),
    ...((control || start) && { runId: 'run' }),
    ...(start && { continueIn: 'project' })
  }
  expect(await device.call('sessions.list', {})).toEqual({ ok: true, value: [row] })
  expect(await device.call('sessions.get', { session: 's' })).toEqual({ ok: true, value: expected })
  expect(await device.call('sessions.read', { session: 's', before: 9 })).toEqual({
    ok: true,
    value: { from: 0, entries: [] }
  })
  expect(sessions.earlier).toHaveBeenCalledWith('s', 9)
  const list = await follow('')
  const timeline = await follow('s')
  expect((await list.next()).value.snapshot).toEqual([row])
  expect((await timeline.next()).value.snapshot).toEqual(expected)
  source.sequence++
  row.title = 'Neu'
  listeners.get('')!()
  listeners.get('s')!()
  expect((await list.next()).value.change).toEqual([row])
  expect((await timeline.next()).value.change).toEqual({ ...expected, sequence: 2 })
  expect(source.requests).toEqual(pending)
  await list.return?.()
  await timeline.return?.()
  expect(listeners.size).toBe(0)
  expect(check).not.toHaveBeenCalled()
})

it('verwirft nach Entzug von Zusatzrechten auch schon angeforderte Änderungen beider Ströme', async () => {
  const { follow, source, listeners, withdraw, device } = setup({ control: true, start: false })
  const list = await follow('')
  const timeline = await follow('s')
  expect((await timeline.next()).value.snapshot.requests).toEqual(pending)
  await list.next()
  source.sequence++
  for (const changed of listeners.values()) changed()
  withdraw()
  expect((await timeline.next()).value).toEqual({ reason: 'access-revoked' })
  expect((await list.next()).value).toEqual({ reason: 'access-revoked' })
  expect(listeners.size).toBe(0)
  expect(await device.call('sessions.get', { session: 's' })).not.toHaveProperty('value.requests')
})

it('liefert keinen Bildschirm über Zustand oder Verlauf', async () => {
  const { source, device, follow } = setup({ control: true, start: true })
  source.terminal = { lines: ['Privat'], row: 0, column: 0, interactive: true }
  expect(await device.call('sessions.get', { session: 's' })).toEqual({ reason: 'not-found' })
  const stream = await follow('s')
  expect((await stream.next()).value).toHaveProperty('reason')
})

it('begrenzt die Geräteansicht auf ihre Eingaben und prüft das Ziel', async () => {
  const { device, sessions } = setup({ control: true, start: true })
  expect(await device.call('sessions.list', { details: true })).toMatchObject({ reason: 'invalid-input' })
  expect(await device.call('sessions.read', { session: 's', before: -1 })).toMatchObject({ reason: 'invalid-input' })
  expect(await device.call('sessions.get', { session: 'fremd' })).toEqual({ reason: 'outside-scope' })
  expect(sessions.read).not.toHaveBeenCalled()
  expect(sessions.earlier).not.toHaveBeenCalled()
})

it('gibt eine während des Lesens entzogene Freigabe nicht mit der Antwort heraus', async () => {
  const { sessions, source, withdraw, device } = setup({ control: true, start: false })
  sessions.read.mockImplementationOnce(async () => {
    withdraw()
    return source
  })
  expect(await device.call('sessions.get', { session: 's' })).toEqual({ reason: 'access-revoked' })
})

it('weist eine Terminal-Session auch ohne verbundenen Bildschirm vor dem Abonnement ab', async () => {
  const { terminal, device, sessions, listeners } = setup({ control: true, start: true })
  terminal.mockReturnValue(true)
  expect(await device.subscribe('sessions.timeline', { session: 's' })).toEqual({ reason: 'unsupported' })
  expect(sessions.read).not.toHaveBeenCalled()
  expect(listeners.size).toBe(0)
})

it('liest nach einer Änderung des Ordnerziels keinen weiteren Rahmen', async () => {
  const { follow, listeners, allowed, sessions } = setup({ control: true, start: true })
  const stream = await follow('s')
  expect((await stream.next()).value).toHaveProperty('snapshot')
  allowed.mockResolvedValue(false)
  listeners.get('s')!()
  expect((await stream.next()).value).toHaveProperty('reason')
  expect(sessions.read).toHaveBeenCalledOnce()
  expect(listeners.size).toBe(0)
})
it('verwirft eine Antwort bei umgelenktem Ziel während des Lesens', async () => {
  const { device, allowed, sessions, source } = setup({ control: false, start: false })
  sessions.read.mockImplementationOnce(async () => {
    allowed.mockResolvedValue(false)
    return source
  })
  expect(await device.call('sessions.get', { session: 's' })).toEqual({ reason: 'outside-scope' })
})

it('bündelt laufende Meldungen vor dem Lesen von Liste und Verlauf und liefert jeweils den letzten Stand', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const { follow, listeners, sessions, source, row } = setup({ control: false, start: false })
  const list = await follow('')
  const timeline = await follow('s')
  await list.next()
  await timeline.next()
  for (let batch = 1; batch <= 5; batch++) {
    for (let i = 0; i < 24; i++) {
      row.title = 'Stand ' + ++source.sequence
      for (const changed of listeners.values()) changed()
      await vi.advanceTimersByTimeAsync(5)
    }
    expect(sessions.list).toHaveBeenCalledTimes(batch + 1)
    expect(sessions.read).toHaveBeenCalledTimes(batch + 1)
    expect((await list.next()).value.change).toEqual([row])
    expect((await timeline.next()).value.change).toMatchObject({ sequence: source.sequence })
  }
  for (const changed of listeners.values()) changed()
  await list.return?.()
  await timeline.return?.()
  await vi.advanceTimersByTimeAsync(120)
  expect(sessions.list).toHaveBeenCalledTimes(6)
  expect(sessions.read).toHaveBeenCalledTimes(6)
})

it('holt Meldungen während eines langsamen Lesens einmal nach', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const { follow, listeners, sessions, source } = setup({ control: false, start: false })
  const timeline = await follow('s')
  await timeline.next()
  const reading = deferred<RemoteView>()
  sessions.read.mockImplementationOnce(() => reading.promise)
  const changed = listeners.get('s')!
  changed()
  await vi.advanceTimersByTimeAsync(120)
  for (let i = 0; i < 10; i++) {
    changed()
    await vi.advanceTimersByTimeAsync(120)
  }
  expect(sessions.read).toHaveBeenCalledTimes(2)
  source.sequence = 3
  reading.resolve({ ...source, sequence: 2 })
  await vi.advanceTimersByTimeAsync(120)
  expect(sessions.read).toHaveBeenCalledTimes(3)
  expect((await timeline.next()).value.change).toMatchObject({ sequence: 2 })
  expect((await timeline.next()).value.change).toMatchObject({ sequence: 3 })
  await timeline.return?.()
})

it.each([true, false])('nennt offene Anfragen in der Liste nur mit dem Recht für Freigaben (%s)', async (control) => {
  const { device, sessions, row, follow } = setup({ control, start: true })
  const asks = { kind: 'question' as const, subject: 'Welches Format?' }
  // Bei einer Idee steht die Anfrage auch als Frage da; was ihr Entwurf offen lässt, dürfen alle wissen.
  const asking = { ...row, asks, idea: { question: 'Welches Format?' } }
  const drafted = { ...row, id: 't', idea: { question: 'Trennzeichen?' } }
  sessions.list.mockResolvedValue([asking, drafted] as never)
  const value = control ? [asking, drafted] : [{ ...row, idea: {} }, drafted]
  expect(await device.call('sessions.list', {})).toEqual({ ok: true, value })
  const list = await follow('')
  expect((await list.next()).value.snapshot).toEqual(value)
  await list.return?.()
})

it('schickt dieselben Zeilen nicht noch einmal, auch wenn inzwischen Zeit verging', async () => {
  vi.useFakeTimers()
  const { follow, listeners, sessions, row } = setup(rights[1]!)
  let title = 'Session'
  const began = Date.now()
  sessions.list.mockImplementation(async () => [{ ...row, title, quietMs: Date.now() - began }] as never)
  const list = await follow('')
  expect(await list.next()).toMatchObject({ value: { snapshot: [{ title: 'Session' }] } })
  const next = list.next()
  const seen = vi.fn()
  void next.then(seen)
  await vi.advanceTimersByTimeAsync(5_000)
  listeners.get('')!()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(sessions.list).toHaveBeenCalledTimes(2)
  expect(seen).not.toHaveBeenCalled()
  title = 'Neu'
  listeners.get('')!()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(await next).toMatchObject({ value: { change: [{ title: 'Neu' }] } })
  await list.return?.()
})
