import { testNativeSessions } from '@tests/fakes/native-registry'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { expect, it } from 'vitest'
import { withNativeDrafts } from '@src/main/adapters/app-data/native-drafts'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeHistory } from '@src/main/ports/native-history'
import { memoryAppData, contentIn } from '@tests/fakes/app-data'
import { memoryHistory } from '@tests/fakes/native-history'
import { chat } from './native-history.testutil'

const draft = (text: string) => ({
  text,
  revision: text,
  quote: 'Zitat',
  items: [],
  references: [],
  planning: true as const
})
function first(history: NativeHistory) {
  const read = history.load()
  if ('reason' in read) throw Error(read.reason)
  return read.value[0]!
}
function setup() {
  const { appData } = memoryAppData()
  const old = memoryHistory(appData)
  old.load()
  const entry = chat(0, 1)
  entry.draft = draft('alt')
  expect(old.save(entry)).toEqual({ value: true })
  const open = () => withNativeDrafts(memoryHistory(appData), appData)
  return { appData, open, entry }
}
it('zieht einmal um, behält die alte Datei und schützt parallele Fenster', () => {
  const { appData, open } = setup()
  const a = open(),
    b = open()
  const entry = first(a),
    other = first(b)
  expect(entry.draft).toEqual(draft('alt'))
  entry.draft = draft('neu')
  expect(a.drafts!.save(entry, 'alt')).toEqual({ value: true })
  expect(a.save(entry)).toEqual({ value: true })
  expect(b.drafts!.save({ ...other, draft: draft('veraltet') }, 'alt')).toEqual({ reason: 'busy' })
  expect(first(open()).draft).toEqual(draft('neu'))
  const earlier = memoryHistory(appData)
  const after = first(earlier)
  expect(after.draft).toEqual(draft('alt'))
  earlier.save({ ...after, draft: draft('zurück') })
  expect(first(open()).draft).toEqual(draft('neu'))
  expect(first(open()).draft).toEqual(draft('neu'))
  expect(contentIn(appData, APP_FILES.nativeDrafts)?.[entry.conversation.snapshot.sessionId]).toMatchObject({
    alternatives: [draft('zurück')]
  })
})
it('behält nach abgebrochenem Umzug den Chat und wiederholt den Umzug beim Start', () => {
  const { appData, open } = setup()
  const adapter = withNativeDrafts(memoryHistory(appData), { ...appData, update: () => ({ ok: false, reason: 'io' }) })
  expect(first(adapter).draft).toEqual(draft('alt'))
  expect(contentIn(appData, APP_FILES.nativeDrafts)).toBeUndefined()
  expect(first(open()).draft).toEqual(draft('alt'))
  expect(contentIn(appData, APP_FILES.nativeDrafts)).toBeDefined()
})
it('kennt mehrere Composer ohne Chat und prüft beim Schreiben die Revision', () => {
  const { open, entry } = setup()
  const store = open().drafts!
  const root = entry.environment
  expect(store.write(root, 'eins', null, draft('A'))).toEqual({ value: true })
  expect(store.write(root, 'zwei', null, draft('B'))).toEqual({ value: true })
  expect(store.write(root, 'eins', null, draft('C'))).toEqual({ reason: 'busy' })
  expect(open().drafts!.read(root, 'eins')).toEqual({ value: draft('A') })
  expect(open().drafts!.read(root, 'zwei')).toEqual({ value: draft('B') })
})
it('sichert den Text über den Session-Dienst und behält bei einem Konflikt die letzte Fassung', () => {
  const { open, entry } = setup()
  const sessions = testNativeSessions(open(), fakeNativeProvider('wait'), fakeNativeFolders())
  const sessionId = entry.conversation.snapshot.sessionId
  const save = (text: string) =>
    sessions.saveDraft(entry.environment, { sessionId, previous: 'alt', draft: draft(text) })
  expect(save('neu')).toEqual({ value: true })
  expect(save('veraltet')).toEqual({ reason: 'busy' })
  expect(first(open()).draft).toEqual(draft('neu'))
  sessions.dispose()
})

it('liest den Composer nach Neustart und löscht nur die tatsächlich abgeschickte Fassung', () => {
  const { open, entry } = setup()
  const root = entry.environment
  const start = () => testNativeSessions(open(), fakeNativeProvider('wait'), fakeNativeFolders())
  const firstWindow = start()
  const key = 'new:projekt'
  const firstText = { previous: null, draft: draft('A') }
  expect(firstWindow.composerDraft(root, key)).toEqual({ value: null })
  expect(firstWindow.composerDraft(root, key, firstText)).toEqual({ value: draft('A') })
  firstWindow.dispose()
  expect(firstWindow.composerDraft(root, key)).toEqual({ reason: 'storage' })

  const next = start()
  expect(next.composerDraft(root, key)).toEqual({ value: draft('A') })
  expect(next.composerDraft(root, key, { previous: 'A', draft: draft('B') })).toEqual({ value: draft('B') })
  expect(next.composerDraft(root, key, firstText)).toEqual({ reason: 'busy' })
  next.composerDraft(root, key, undefined, 'A')
  expect(next.composerDraft(root, key)).toEqual({ value: draft('B') })
  expect(next.composerDraft(root, key, undefined, 'B')).toEqual({ value: null })
  expect(next.composerDraft(root, key)).toEqual({ value: null })
  next.dispose()
})

it('meldet Lese- und Löschfehler am Composer, ohne einen leeren Entwurf vorzutäuschen', () => {
  const { appData, entry } = setup()
  const history = withNativeDrafts(memoryHistory(appData), {
    ...appData,
    read: () => ({ ok: false, reason: 'io' }),
    update: () => ({ ok: false, reason: 'io' })
  })
  const sessions = testNativeSessions(history, fakeNativeProvider('wait'), fakeNativeFolders())
  expect(sessions.composerDraft(entry.environment, 'new:')).toEqual({ reason: 'storage' })
  expect(sessions.composerDraft(entry.environment, 'new:', undefined, 'A')).toEqual({ reason: 'storage' })
  sessions.dispose()
})

it('aktualisiert bei erneuter Übergabe nach einem Registerfehler die Kopie am Chat', () => {
  const { open } = setup()
  const store = open()
  store.load()
  const item = chat(1, 1)
  item.draft = draft('erst')
  expect(store.save(item)).toEqual({ value: true })
  item.draft = draft('erneut')
  expect(store.save(item)).toEqual({ value: true })
  expect(open().load()).toMatchObject({
    value: expect.arrayContaining([expect.objectContaining({ draft: item.draft })])
  })
  expect(store.drafts!.save({ ...item, draft: draft('danach') }, 'erneut')).toEqual({ value: true })
})

it('bewahrt eine unlesbare Zeile und lässt den Chat wieder speichern', () => {
  const { open, appData, entry } = setup()
  const key = entry.conversation.snapshot.sessionId
  const damaged = { draft: { text: 'retten' }, künftigesFeld: 42 }
  appData.update(APP_FILES.nativeDrafts, () => ({ [key]: damaged }))
  const a = open(),
    b = open()
  const left = first(a),
    right = first(b)
  expect(a.drafts!.save({ ...left, draft: draft('neu') }, 'alt')).toEqual({ value: true })
  expect(b.drafts!.save({ ...right, draft: draft('zweiter') }, 'alt')).toEqual({ reason: 'busy' })
  expect(first(open()).draft).toEqual(draft('neu'))
  expect(contentIn(appData, APP_FILES.nativeDrafts)?.[key]).toMatchObject({ unreadable: [damaged] })
})

it('weist beim Rückwechsel auf den zweiten Entwurf hin, ohne seinen Zugriff zu übernehmen', () => {
  const { open, appData } = setup()
  const current = open()
  const entry = first(current)
  const restricted = { ...draft('neu'), options: { model: 'm', profile: 'read-only' as const, effort: null } }
  expect(current.drafts!.save({ ...entry, draft: restricted }, 'alt')).toEqual({ value: true })
  const old = memoryHistory(appData)
  const before = first(old)
  old.save({ ...before, draft: { ...draft('älter'), options: { model: 'm', profile: 'approval', effort: null } } })
  const next = open()
  expect(first(next).draft).toEqual(restricted)
  expect(next.notices()).toContainEqual(
    expect.objectContaining({ reason: 'draft-versions', environment: entry.environment })
  )
})
