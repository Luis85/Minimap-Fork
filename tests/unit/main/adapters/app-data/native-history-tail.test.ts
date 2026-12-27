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
  const history = jsonNativeHistory(data, () => time)
  expect(history.replace(entries)).toEqual({ value: true })
  update.mockClear()
  const written = () => update.mock.calls.map(([file]) => file).filter((file) => file !== APP_FILES.nativeOwnerOptions)
  const loaded = () => {
    const read = jsonNativeHistory(data).load()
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

it('lässt ein Ende liegen, das nicht zur großen Datei gehört', () => {
  const entries = [chat(0, 2)]
  const { data, history, loaded } = setup(entries)
  answer(entries[0]!, 'neu')
  history.replace(entries, new Set(entries))
  // Eine ältere App hat weitergeschrieben; sie kennt das Ende nicht.
  const other = [chat(0, 4)]
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: other }))
  expect(loaded()).toEqual(other)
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
