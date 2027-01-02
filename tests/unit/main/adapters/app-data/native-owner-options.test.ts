// Die Wahl des Besitzers je nativer Session (E329): im alten Bestand in einer eigenen Datei, seit dem Umzug am Chat. Keine
// Störung lockert sie.
import { expect, it } from 'vitest'
import { memoryHistory } from '@tests/fakes/native-history'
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
/** Der alte Bestand: der Verlauf, daneben die Wahl mit den letzten zwei Aufträgen, die sie kannte. */
function older(turns: string[], stored?: { turn: string; after?: string | null }) {
  const data = nativeAppData()
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [chat(turns)] }))
  if (stored)
    data.update(APP_FILES.nativeOwnerOptions, () => ({
      format: 1,
      sessions: { [sessionId]: { ...stored, options: approval } }
    }))
  return data
}
function loaded(data: Pick<AppData, 'read' | 'update'>) {
  const read = memoryHistory(data).load()
  if ('reason' in read) throw new Error(read.reason)
  return read.value[0]?.ownerOptions
}

it('steht seit dem Umzug am Chat und überlebt den Neustart', () => {
  const data = nativeAppData()
  expect(memoryHistory(data).save(chat(['a'], approval))).toEqual({ value: true })
  expect(loaded(data)).toEqual(approval)
  expect(data.read(APP_FILES.nativeOwnerOptions)).toEqual({ ok: true, value: undefined })
})

it('zieht aus der eigenen Datei des alten Bestands mit um', () => {
  const data = older(['a'], { turn: 'a', after: null })
  expect(loaded(data)).toEqual(approval)
  data.update(APP_FILES.nativeOwnerOptions, () => ({ format: 1, sessions: {} }))
  expect(loaded(data)).toEqual(approval)
})

it.each([
  ['danach arbeitete eine ältere Fassung weiter', ['a', 'b'], { turn: 'a', after: null }, undefined],
  ['Minimap endete zwischen beiden Dateien', ['a'], { turn: 'b', after: 'a' }, approval],
  ['nach diesem Abbruch arbeitete eine ältere Fassung weiter', ['a', 'c'], { turn: 'b', after: 'a' }, undefined],
  ['es gibt die Datei nicht', ['a'], undefined, undefined]
])('%s', (_case, turns, stored, expected) => {
  expect(loaded(older(turns, stored))).toEqual(expected)
})

it.each([
  ['nicht zu lesen', undefined],
  ['in fremder Form', { format: 1, sessions: { [sessionId]: { profile: 'full' } } }]
])('ist die Datei %s, gilt „Nur lesen“ statt der Wahl des letzten Laufs', (_case, value) => {
  const data = older(['a'], { turn: 'a' })
  const read: AppData['read'] = (file) =>
    file !== APP_FILES.nativeOwnerOptions
      ? data.read(file)
      : value
        ? { ok: true, value }
        : { ok: false, reason: 'corrupt' }
  expect(loaded({ ...data, read })).toEqual({ ...approval, profile: 'read-only' })
})
