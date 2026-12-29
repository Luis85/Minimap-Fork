/** Der Abgleich mit dem alten Bestand (remote-control/382): die engere Wahl gilt, und kein Hinweis geht verloren. */
import { describe, expect, it } from 'vitest'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { chatName, idOf, wholeName } from '@src/main/adapters/app-data/chat-text'
import { APP_FILES } from '@src/main/ports/app-data'
import type { ChatFiles } from '@src/main/ports/chat-files'
import type { NativeEntry } from '@src/main/ports/native-history'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { memoryChatFiles, memoryHistory } from '@tests/fakes/native-history'
import { answer, chat, lastTexts } from './native-history.testutil'

type Data = ReturnType<typeof nativeAppData>
const older = (data: Data, entry: NativeEntry) =>
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [structuredClone(entry)] }))

/** Umgezogen mit `before`, hier zu `mine` geändert, und dann liegt im alten Bestand `there`. */
function changed(before: NativeEntry, mine: NativeEntry, there: NativeEntry): Data {
  const data = nativeAppData()
  older(data, before)
  const history = memoryHistory(data)
  history.load()
  if (mine !== before) expect(history.save(mine)).toEqual({ value: true })
  // Beide Seiten kennen den Stand von hier; danach ändert sich nur der alte Bestand.
  older(data, mine)
  memoryHistory(data).load()
  older(data, there)
  return data
}
function opened(data: Data) {
  const history = memoryHistory(data)
  const read = history.load()
  if ('reason' in read) throw Error(read.reason)
  return { entry: read.value[0]!, notices: history.notices().map(({ reason }) => reason) }
}

describe('unterscheidet sich der Zugriff, gilt der engere', () => {
  const choice = (profile: 'read-only' | 'approval' | 'full', shell?: true) => ({
    ownerOptions: { model: 'm', effort: null, profile, ...(shell && { shell }) }
  })
  it.each([
    ['dort „full“, hier „Nur lesen“', choice('full'), choice('read-only'), choice('read-only')],
    ['dort „Nur lesen“, hier „full“', choice('read-only'), choice('full'), choice('read-only')],
    ['dort mit Shell, hier ohne', choice('approval', true), choice('approval'), choice('approval')],
    ['dort „full“, hier Freigaben mit Shell', choice('full'), choice('approval', true), choice('approval', true)],
    ['auf beiden Seiten „full“', choice('full'), choice('full'), choice('full')]
  ])('%s', (_name, there, here, expected) => {
    const entry: NativeEntry = { ...chat(0, 2), title: 'Alt', ...there }
    const data = changed(entry, { ...chat(0, 2), title: 'Neu', ...here }, entry)
    expect(opened(data).entry).toMatchObject({ title: 'Alt', ...expected })
    expect(opened(data).entry.ownerOptions).toEqual(expected.ownerOptions)
  })
})

/** Ab dem Schritt `stop` geschieht nichts mehr: Der Prozess ist weg. */
function dyingAt(files: ChatFiles, stop: number) {
  let steps = 0
  const until =
    <In extends unknown[], Out extends object>(run: (...args: In) => Out) =>
    (...args: In): Out | { reason: 'storage' } =>
      (steps += 1) < stop ? run(...args) : { reason: 'storage' }
  return {
    files: { ...files, write: until(files.write), remove: until(files.remove) },
    isDone: () => steps < stop
  }
}

describe('bricht der Abgleich ab, sagt der nächste Start, was zu sagen war', () => {
  const old: NativeEntry = { ...chat(0, 2), title: 'Alt' }
  it.each<[string, () => Data]>([
    ['older-state', () => changed(old, { ...chat(0, 2), title: 'Neu' }, old)],
    [
      'incomplete',
      () => {
        const data = changed(old, old, old)
        memoryChatFiles(data).remove(wholeName(chatName(idOf(old))))
        return data
      }
    ]
  ])('%s', (reason, prepare) => {
    for (let stop = 1, isDone = false; !isDone; stop += 1) {
      const data = prepare()
      const dying = dyingAt(memoryChatFiles(data), stop)
      chatHistory(data, dying.files).load()
      isDone = dying.isDone()
      const next = opened(data)
      if (!isDone) expect(next.notices, `Schritt ${stop}`).toEqual([reason])
      expect(next.entry.title).toBe('Alt')
      expect(opened(data).notices, `danach, Schritt ${stop}`).toEqual([])
    }
  })
})

it('ging es dort wirklich weiter, gilt der Stand von dort ohne Hinweis', () => {
  const entry: NativeEntry = { ...chat(0, 2), title: 'Alt' }
  const there = structuredClone(entry)
  there.title = 'Dort umbenannt'
  answer(there, 'dort')
  const { entry: now, notices } = opened(changed(entry, entry, there))
  expect(now.title).toBe('Dort umbenannt')
  expect(lastTexts(now).at(-1)).toBe('dort')
  expect(notices).toEqual([])
})

describe('fehlte der Chat hier, kommt kein Zugriff ohne Freigaben zurück', () => {
  const full = { model: 'm', effort: null, profile: 'full' as const }
  const readOnly = { ownerOptions: { ...full, profile: 'read-only' } }
  /** Ein Chat mit einem Auftrag, der beim Umzug noch lief. */
  function working(): NativeEntry {
    const entry = chat(0, 2)
    const { snapshot } = entry.conversation
    const running = { phase: 'active', config: { ...full, cwd: '/repo' }, runId: 'lauf-1', pending: [] }
    entry.conversation.snapshot = { ...snapshot, ...running } as never
    return entry
  }
  function withoutFile(entry: NativeEntry): Data {
    const data = changed(entry, entry, entry)
    memoryChatFiles(data).remove(wholeName(chatName(idOf(entry))))
    // Erst mit einer Änderung dort gleicht der Start ab.
    older(data, { ...entry, title: 'Dort' })
    return data
  }

  it.each<[string, NativeEntry]>([
    ['„workspace“', { ...chat(0, 2), ownerOptions: { ...full, profile: 'workspace' } }],
    ['der Auftrag, der gerade lief', working()]
  ])('%s', (_name, entry) => {
    expect(opened(withoutFile(entry)).entry).toMatchObject(readOnly)
  })

  it('auch nicht, wenn der Abgleich zwischen Chat und Stand abbricht', () => {
    const entry: NativeEntry = { ...chat(0, 2), ownerOptions: full, allowsAll: true }
    for (let stop = 1, isDone = false; !isDone; stop += 1) {
      const data = withoutFile(entry)
      const dying = dyingAt(memoryChatFiles(data), stop)
      chatHistory(data, dying.files).load()
      isDone = dying.isDone()
      for (const _start of [1, 2]) {
        const now = opened(data).entry
        expect(now, `Schritt ${stop}`).toMatchObject(readOnly)
        expect(now).not.toHaveProperty('allowsAll')
      }
    }
  })
})
