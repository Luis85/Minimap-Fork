/**
 * Native Sessions melden Status und Ende über die eine Quelle `session-events.ts` (session-ereignisse/02): jeder
 * Wechsel von `nativeStatus` sofort, gleiche Werte nicht doppelt, nichts beim Laden des Registers.
 */
import { expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { absolutePath } from '@src/shared/brands'
import { createNativeSessions } from '@src/main/sessions'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { createSessionOwnership } from '@src/main/providers'
import { accountId } from '@src/shared/sessions/native-values'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { recordingEvents } from '@tests/fakes/event-sink'
import { asObject } from '@src/shared/util/as-object'

const root = absolutePath('/a')
const draftOf = (sessionId: string) => ({
  commandId: 'one',
  sessionId: sessionId as never,
  prompt: 'Test',
  references: [],
  options: { profile: 'read-only' as const, effort: null, model: 'm' }
})

function registryWith(
  mode: 'question' | 'complete' | 'wait',
  data = nativeAppData(),
  provider = fakeNativeProvider(mode)
) {
  const sink = recordingEvents()
  const source = createSessionEvents({ sink, environments: () => [] })
  const readText = vi.fn(async () => ({ text: 'alt', version: '1' }))
  const registry = createNativeSessions(
    data,
    provider,
    fakeNativeFolders(),
    { readText },
    undefined,
    createSessionOwnership(),
    [],
    undefined,
    undefined,
    source
  )
  /** Was gemeldet wurde, kurz: der Status oder der Name des Ereignisses. */
  const reported = () =>
    sink.events.map((event) => asObject(event.payload)['status'] ?? event.name.replace('session.', ''))
  return { registry, provider, sink, reported, data }
}

async function opened(mode: 'question' | 'complete' | 'wait') {
  const parts = registryWith(mode)
  const reply = await parts.registry.open(root)
  if ('reason' in reply) throw Error(reply.reason)
  const { sessionId } = reply.value.snapshot
  const found = parts.registry.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  return { ...parts, item: found.value, sessionId }
}

it('eine neue Session meldet ihren ersten Status mit kind native, Anbieter und Umgebung', async () => {
  const { sink, sessionId } = await opened('wait')
  expect(sink.events.map(({ name, payload }) => [name, payload])).toEqual([
    ['session.status-changed', { sessionId, kind: 'native', provider: 'fake', status: 'free', environment: root }]
  ])
  expect(sink.events[0]?.payload).not.toHaveProperty('parent')
})

it('started, requested, resolved, completed: genau eine Meldung je Wechsel, keine bei gleichem Status', async () => {
  const { item, sessionId, reported } = await opened('question')
  await item.start(draftOf(sessionId))
  const state = item.snapshot
  if (state.phase !== 'active') throw Error('Lauf fehlt')
  const [request] = state.pending
  if (!request) throw Error('Frage fehlt')

  await item.answer({ sessionId, runId: state.runId, ...request, decision: 'deny' })

  // `text-delta` zwischen `started` und `requested` ändert den Status nicht.
  expect(reported()).toEqual(['free', 'running', 'needs-you', 'running', 'free'])
})

it('Unterbrechen meldet nichts für interrupting, nur das Ende des Laufs', async () => {
  const { item, sessionId, reported } = await opened('wait')
  await item.start(draftOf(sessionId))
  const state = item.snapshot
  if (state.phase !== 'active') throw Error('Lauf fehlt')

  await item.interrupt({ sessionId, runId: state.runId })

  expect(reported()).toEqual(['free', 'running', 'free'])
})

it('Wiederverbinden: running, reconnecting, running meldet nichts', async () => {
  const parts = registryWith('wait')
  const emits: ((event: never) => void)[] = []
  const open = parts.provider.open.bind(parts.provider)
  parts.provider.open = (input, emit) => {
    emits.push(emit as never)
    return open(input, emit)
  }
  const reply = await parts.registry.open(root)
  if ('reason' in reply) throw Error(reply.reason)
  const { sessionId } = reply.value.snapshot
  const found = parts.registry.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  await item.start(draftOf(sessionId))
  parts.provider.recover = async (snapshot) => ({ value: snapshot })

  emits[0]?.({ kind: 'connection-lost', sessionId, sequence: item.snapshot.sequence + 1 } as never)
  expect(item.snapshot).toMatchObject({ phase: 'active', control: 'reconnecting' })
  await vi.waitFor(() => expect(item.snapshot).not.toHaveProperty('control'))

  expect(parts.reported()).toEqual(['free', 'running'])
})

it('Schließen meldet genau einmal session.ended, Fortsetzen meldet den Status zurück', async () => {
  const { item, sink, sessionId, reported } = await opened('wait')

  expect(await item.close()).toEqual({ value: true })
  expect(await item.close()).toEqual({ reason: 'connection-lost' })
  expect(await item.resume()).toHaveProperty('value')
  await item.start(draftOf(sessionId))

  expect(reported()).toEqual(['free', 'ended', 'free', 'running'])
  expect(sink.events[1]?.payload).toEqual({ sessionId, kind: 'native', provider: 'fake' })
})

it('Verbindung verloren ohne Wiederanbindung meldet einmal session.ended', async () => {
  const parts = registryWith('wait')
  let emit: ((event: never) => void) | undefined
  const open = parts.provider.open.bind(parts.provider)
  parts.provider.open = (input, source) => {
    emit = source as never
    return open(input, source)
  }
  const reply = await parts.registry.open(root)
  if ('reason' in reply) throw Error(reply.reason)
  const { sessionId } = reply.value.snapshot
  const found = parts.registry.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  await found.value.start(draftOf(sessionId))

  const sequence = found.value.snapshot.sequence
  emit?.({ kind: 'connection-lost', sessionId, sequence: sequence + 1 } as never)
  emit?.({ kind: 'connection-lost', sessionId, sequence: sequence + 2 } as never)

  expect(parts.reported().filter((name) => name === 'ended')).toHaveLength(1)
  expect(parts.reported().at(-1)).toBe('ended')
})

it('eine Subsession trägt parent aus parentLink.sessionId', async () => {
  const { registry, provider, sink, sessionId: parent } = await opened('wait')
  const account = parse(accountId, 'local')
  const child = await registry.openLinked(root, root, 'kind', provider, {
    accountId: account,
    text: '',
    name: 'Teilaufgabe',
    parentLink: { kind: 'task', id: 'link', sessionId: parent }
  })
  if ('reason' in child) throw Error(child.reason)

  expect(sink.events.at(-1)?.payload).toEqual({
    sessionId: child.value.snapshot.sessionId,
    kind: 'native',
    provider: 'fake',
    status: 'free',
    environment: root,
    parent
  })
})

it('das Register mit drei gespeicherten Sessions laden meldet nichts, erst ein Wechsel danach', async () => {
  const data = nativeAppData()
  const before = registryWith('wait', data)
  const ids = []
  for (const _ of [1, 2, 3]) {
    const reply = await before.registry.open(root)
    if ('reason' in reply) throw Error(reply.reason)
    ids.push(reply.value.snapshot.sessionId)
  }
  // Die dritte läuft beim Speichern noch: Beim Laden wird sie als unklar beendet, ohne Meldung.
  const running = before.registry.find(root, ids[2]!)
  if ('reason' in running) throw Error(running.reason)
  await running.value.start(draftOf(ids[2]!))

  const after = registryWith('wait', data)
  const listed = after.registry.list(root)
  if ('reason' in listed) throw Error(listed.reason)
  expect(listed.value).toHaveLength(3)
  const free = after.registry.find(root, ids[0]!)
  if ('reason' in free) throw Error(free.reason)
  // Erneutes Anhängen an eine freie Session ist kein Wechsel.
  expect(await free.value.resume()).toHaveProperty('value')
  expect(after.reported()).toEqual([])

  await free.value.start(draftOf(ids[0]!))
  expect(after.reported()).toEqual(['running'])
})
