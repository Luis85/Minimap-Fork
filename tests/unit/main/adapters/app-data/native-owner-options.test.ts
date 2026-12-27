// Die Wahl des Besitzers je nativer Session (E329) in ihrer eigenen Datei: Die Verlaufsdatei bleibt für ältere Fassungen
// lesbar, und keine Störung lockert die Wahl.
import { expect, it, vi } from 'vitest'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { nativeAppData } from '@tests/fakes/native-app-data'

const sessionId = 'b26ed63f-8ae6-4daa-9320-9e234eacb754'
const approval = { model: 'm', effort: null, profile: 'approval' } as const
const last = { ...approval, profile: 'workspace', cwd: '/repo' } as const

/** Ein Chat mit diesen Aufträgen; der letzte Lauf hatte „Im Arbeitsordner“. */
function chat(turns: string[], ownerOptions?: NativeEntry['ownerOptions']): NativeEntry {
  const history = turns.map((commandId, index) => ({
    commandId,
    prompt: 'Text',
    events: [{ sessionId, runId: commandId, kind: 'completed', sequence: index + 1 }]
  }))
  const snapshot = {
    ...{ sessionId, phase: 'free', accountId: 'one', providerId: 'codex', threadId: sessionId },
    ...{
      sequence: turns.length,
      lastRun: turns.length ? { runId: turns.at(-1), config: last, result: { kind: 'completed' } } : null
    }
  }
  const entry = { environment: '/repo', cwd: '/repo', kind: 'native', conversation: { snapshot, history } }
  return { ...entry, ...(ownerOptions && { ownerOptions }) } as unknown as NativeEntry
}
const fileOf = (data: Pick<AppData, 'read'>, file: (typeof APP_FILES)[keyof typeof APP_FILES]) => {
  const read = data.read(file)
  return read.ok ? read.value : undefined
}
function loaded(data: Pick<AppData, 'read' | 'update'>) {
  const read = jsonNativeHistory(data).load()
  if ('reason' in read) throw new Error(read.reason)
  return read.value[0]?.ownerOptions
}

it('überlebt den Neustart und steht nicht in der Verlaufsdatei, die ältere Fassungen streng lesen', () => {
  const data = nativeAppData()
  expect(jsonNativeHistory(data).replace([chat(['a'], approval)])).toEqual({ value: true })
  expect(JSON.stringify(fileOf(data, APP_FILES.nativeSessions))).not.toContain('ownerOptions')
  expect(loaded(data)).toEqual(approval)
})

it('gilt nicht mehr, wenn eine ältere Fassung danach weitergearbeitet hat', () => {
  const data = nativeAppData()
  jsonNativeHistory(data).replace([chat(['a'], approval)])
  const older = chat(['a', 'b'])
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [older] }))
  expect(loaded(data)).toBeUndefined()
})

it('gilt weiter, wenn Minimap zwischen beiden Dateien endete, bis eine ältere Fassung weiterarbeitet', () => {
  const data = nativeAppData()
  jsonNativeHistory(data).replace([chat(['a'], { ...approval, profile: 'workspace' })])
  const broken = { ...data, update: vi.fn(data.update) }
  broken.update.mockImplementation((file, change) =>
    file === APP_FILES.nativeSessions ? { ok: false, reason: 'io' } : data.update(file, change)
  )
  expect(jsonNativeHistory(broken).replace([chat(['a', 'b'], approval)])).toEqual({ reason: 'storage' })
  expect(loaded(data)).toEqual(approval)
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [chat(['a', 'c'])] }))
  expect(loaded(data)).toBeUndefined()
})

it.each([
  ['nicht zu lesen', undefined],
  ['in fremder Form', { format: 1, sessions: { [sessionId]: { profile: 'full' } } }]
])('ist die Datei %s, gilt „Nur lesen“ statt der Wahl des letzten Laufs', (_case, value) => {
  const data = nativeAppData()
  jsonNativeHistory(data).replace([chat(['a'], approval)])
  const read: AppData['read'] = (file) =>
    file !== APP_FILES.nativeOwnerOptions
      ? data.read(file)
      : value
        ? { ok: true, value }
        : { ok: false, reason: 'corrupt' }
  expect(loaded({ ...data, read })).toEqual({ ...approval, profile: 'read-only' })
})

it('ohne die Datei bleibt es bei der Wahl des letzten Laufs, und ein Chat ohne Wahl legt sie nicht an', () => {
  const data = nativeAppData()
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [chat(['a'])] }))
  const history = jsonNativeHistory(data)
  const read = history.load()
  expect('value' in read && read.value[0]?.ownerOptions).toBeUndefined()
  if ('value' in read) history.replace(read.value)
  expect(fileOf(data, APP_FILES.nativeOwnerOptions)).toBeUndefined()
})

it('schreibt die Datei nur bei neuer Wahl oder neuem Auftrag und nimmt gelöschte Chats heraus', () => {
  const data = nativeAppData()
  const update = vi.fn(data.update)
  const history = jsonNativeHistory({ ...data, update })
  const writes = () => update.mock.calls.filter(([file]) => file === APP_FILES.nativeOwnerOptions).length
  history.load()
  for (let time = 0; time < 3; time++) history.replace([chat(['a'], approval)])
  expect(writes()).toBe(1)
  history.replace([chat(['a', 'b'], approval)])
  expect(writes()).toBe(2)
  history.replace([])
  expect(fileOf(data, APP_FILES.nativeOwnerOptions)).toEqual({ format: 1, sessions: {} })
})
