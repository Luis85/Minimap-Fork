/** Das neue Ende der Verläufe neben ihrer großen Datei (remote-control/313). */
import { expect, it, vi } from 'vitest'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { answer, chat, lastTexts } from './native-history.testutil'

function setup(entries: NativeEntry[]) {
  const data = nativeAppData()
  const update = vi.spyOn(data, 'update')
  let time = 0
  const history = jsonNativeHistory(data, undefined, () => time)
  expect(history.replace(entries)).toEqual({ value: true })
  update.mockClear()
  const written = () => update.mock.calls.map(([file]) => file).filter((file) => file !== APP_FILES.nativeOwnerOptions)
  // Nur lesen: In der App gibt es nie zwei Register über denselben Dateien.
  const loaded = () => {
    const read = jsonNativeHistory({ ...data, update: () => ({ ok: false, reason: 'io' }) }).load()
    if ('reason' in read) throw Error(read.reason)
    return read.value
  }
  return { data, history, written, loaded, pass: (ms: number) => (time += ms) }
}

it('schreibt bei einem neuen Textstück nur die laufende Runde und liest danach alles wieder', () => {
  const entries = [chat(0, 30), chat(1, 3)]
  const { data, history, written, loaded } = setup(entries)
  answer(entries[0]!, 'neu')
  history.replace(entries, new Set([entries[0]!]))
  expect(written()).toEqual([APP_FILES.nativeSessionsTail])
  const read = data.read(APP_FILES.nativeSessionsTail)
  const text = JSON.stringify(read.ok && read.value)
  expect(text).toContain('Frage 29')
  expect(text).not.toContain('Frage 28')
  expect(text).not.toContain('Frage 2"')
  expect(loaded()).toEqual(entries)
})

it('behält auch das, was in früheren Sicherungen seit der großen dazukam', () => {
  const entries = [chat(0, 2), chat(1, 2)]
  const { history, loaded } = setup(entries)
  answer(entries[0]!, 'eins')
  history.replace(entries, new Set([entries[0]!]))
  answer(entries[1]!, 'zwei')
  history.replace(entries, new Set([entries[1]!]))
  expect(loaded().map(lastTexts)).toEqual([
    ['Antwort', 'eins'],
    ['Antwort', 'zwei']
  ])
})

it('führt neue Runden, eine zurückgenommene und einen neuen Chat', () => {
  const entries = [chat(0, 3)]
  const { history, loaded } = setup(entries)
  const own = entries[0]!.conversation.history
  const last = own.pop()!
  history.replace(entries, new Set([entries[0]!]))
  expect(loaded()[0]?.conversation.history).toHaveLength(2)
  own.push(last)
  entries.push(chat(1, 1))
  history.replace(entries, new Set(entries))
  expect(loaded()).toEqual(entries)
})

it('schreibt nach fünf Minuten und nach vielen Runden wieder alles und leert das Ende', () => {
  const entries = [chat(0, 2)]
  const { data, history, written, pass } = setup(entries)
  history.replace(entries, new Set(entries))
  pass(5 * 60_000)
  history.replace(entries, new Set(entries))
  expect(written()).toEqual([APP_FILES.nativeSessionsTail, APP_FILES.nativeSessions, APP_FILES.nativeSessionsTail])
  expect(data.read(APP_FILES.nativeSessionsTail)).toEqual({ ok: true, value: { format: 1, base: '', entries: [] } })
  const long = [chat(0, 60)]
  history.replace(long, new Set(long))
  expect(written().slice(3)).toEqual([APP_FILES.nativeSessions])
})

/** Lädt wie nach einem Start und gibt dazu zurück, was im Protokoll steht. */
function restart(data: ReturnType<typeof nativeAppData>) {
  const error = vi.fn()
  const history = jsonNativeHistory(data, { error })
  const read = history.load()
  if ('reason' in read) throw Error(read.reason)
  return { history, entries: read.value, logged: error.mock.calls }
}

it('schreibt nach einem Abbruch schon beim Laden wieder alles in die große Datei', () => {
  const entries = [chat(0, 2)]
  const { data, history } = setup(entries)
  answer(entries[0]!, 'neu')
  history.replace(entries, new Set(entries))
  expect(restart(data).logged).toEqual([])
  expect(data.read(APP_FILES.nativeSessions)).toEqual({ ok: true, value: { format: 1, entries } })
  expect(data.read(APP_FILES.nativeSessionsTail)).toEqual({ ok: true, value: { format: 1, base: '', entries: [] } })
})

// Kritisch (remote-control/313): harter Abbruch, dann eine ältere App ohne Wissen vom Ende, dann wieder die neue.
it.each<[string, (entries: NativeEntry[]) => unknown]>([
  ['weitergeschrieben', (entries) => answer(entries[0]!, 'von der älteren')],
  ['einen Chat gelöscht', (entries) => entries.splice(1, 1)],
  ['einen Chat umbenannt', (entries) => Object.assign(entries[1]!, { title: 'Neuer Name' })]
])('holt nichts zurück, nachdem eine ältere App %s hat', (_name, change) => {
  const entries = [chat(0, 2), chat(1, 2)]
  const { data, history, loaded } = setup(entries)
  for (const entry of entries) answer(entry, 'nur im Ende')
  history.replace(entries, new Set(entries))
  // Ab hier gibt es `history` nicht mehr: Minimap ist hart abgebrochen.
  const older = [chat(0, 2), chat(1, 2)]
  change(older)
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: older }))
  const next = restart(data)
  expect(next.entries).toEqual(older)
  expect(next.logged).toEqual([['native-history.tail-ignored', 'stale']])
  next.history.replace(next.entries, new Set(next.entries))
  expect(loaded()).toEqual(older)
  expect(JSON.stringify(data.read(APP_FILES.nativeSessionsTail))).not.toContain('nur im Ende')
})

it.each([
  ['kein JSON', { ok: false, reason: 'corrupt' } as const],
  ['eine andere Form', { ok: true, value: { format: 1, base: 'x', entries: [{}] } } as const]
])('startet mit der großen Datei, wenn das Ende beschädigt ist: %s', (_name, broken) => {
  const entries = [chat(0, 2)]
  const { data } = setup(entries)
  const read = data.read
  data.read = (file) => (file === APP_FILES.nativeSessionsTail ? broken : read(file))
  const next = restart(data)
  expect(next.entries).toEqual(entries)
  expect(next.logged).toEqual([['native-history.tail-ignored', 'corrupt']])
})

it('bringt einen gelöschten Chat nicht zurück, auch wenn Minimap vor dem Leeren des Endes abbricht', () => {
  const entries = [chat(0, 2), chat(1, 2)]
  const { data, history, loaded } = setup(entries)
  answer(entries[1]!, 'geheim')
  history.replace(entries, new Set([entries[1]!]))
  const write = data.update
  data.update = (file, change) =>
    file === APP_FILES.nativeSessionsTail ? { ok: false, reason: 'io' } : write(file, change)
  expect(history.replace([entries[0]!])).toEqual({ value: true })
  expect(loaded()).toEqual([entries[0]])
  data.update = write
  // Das Leeren holt die nächste vollständige Sicherung nach.
  history.replace([entries[0]!])
  expect(JSON.stringify(data.read(APP_FILES.nativeSessionsTail))).not.toContain('geheim')
})

it('meldet eine gescheiterte Sicherung des Endes und schreibt nach dem Start zuerst alles', () => {
  const entries = [chat(0, 2)]
  const { data, history, written } = setup(entries)
  const again = jsonNativeHistory(data)
  again.load()
  again.replace(entries, new Set(entries))
  expect(written()[0]).toBe(APP_FILES.nativeSessions)
  data.update = () => ({ ok: false, reason: 'io' })
  expect(history.replace(entries, new Set(entries))).toEqual({ reason: 'storage' })
})

it('liest den ganzen Bestand auch mit einem Verweis, den erst eine neuere App kennt; nur dieser fällt weg', () => {
  const entries = [chat(0, 1), chat(1, 2)]
  const { data, loaded } = setup(entries)
  const quote = { kind: 'quote' as const, text: 'Zitat' }
  const known = structuredClone(entries)
  known[0]!.conversation.history[0]!.references = [quote]
  const stored = structuredClone(known)
  stored[0]!.conversation.history[0]!.references!.push({ kind: 'aus-der-zukunft', id: 1 } as unknown as typeof quote)
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: stored }))
  expect(loaded()).toEqual(known)
})
