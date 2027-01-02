/** Der Umzug der Chats in eigene Dateien (remote-control/375, kritisch): Der alte Bestand bleibt liegen, und nichts fehlt. */
import { describe, expect, it, vi } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { memoryHistory } from '@tests/fakes/native-history'
import { answer, chat, entriesOf, older } from './native-history.testutil'

describe('Umzug', () => {
  it('schreibt jeden Chat einzeln, lässt den alten Bestand liegen und geschieht einmal', () => {
    const data = nativeAppData()
    const entries = [chat(0, 5), chat(1, 3)]
    older(data, entries)
    const before = data.read(APP_FILES.nativeSessions)
    expect(entriesOf(data)).toEqual(expect.arrayContaining(entries))
    expect(data.read(APP_FILES.nativeSessions)).toEqual(before)
    const update = vi.spyOn(data, 'update')
    expect(entriesOf(data)).toEqual(expect.arrayContaining(entries))
    expect(update).not.toHaveBeenCalled()
  })

  it('bricht an jeder Stelle ab, ohne dass etwas fehlt: Der alte Bestand gilt, und der nächste Start beginnt von vorn', () => {
    const entries = [chat(0, 5), chat(1, 3)]
    for (let stop = 0; ; stop += 1) {
      const data = nativeAppData()
      older(data, entries)
      const write = data.update
      let writes = 0
      data.update = (file, change) => ((writes += 1) <= stop ? write(file, change) : { ok: false, reason: 'io' })
      // Die volle Platte lässt lesen, aber nichts sichern.
      const history = memoryHistory(data)
      const read = history.load()
      expect('value' in read && read.value).toEqual(expect.arrayContaining(entries))
      if (writes <= stop) return expect(stop).toBeGreaterThan(5)
      expect(history.save(entries[0]!)).toEqual({ reason: 'storage' })
      // Dazwischen löscht der Nutzer in der älteren App einen Chat.
      data.update = write
      older(data, [entries[1]!])
      expect(entriesOf(data)).toEqual([entries[1]])
    }
  })

  it('holt den Umzug beim Sichern nach, sobald wieder Platz ist', () => {
    const data = nativeAppData()
    const entries = [chat(0, 5), chat(1, 3)]
    older(data, entries)
    const update = vi.spyOn(data, 'update').mockReturnValue({ ok: false, reason: 'io' })
    let time = 0
    const history = memoryHistory(data, undefined, { now: () => time })
    history.load()
    answer(entries[0]!, 'neu')
    expect(history.save(entries[0]!)).toEqual({ reason: 'storage' })
    update.mockRestore()
    // Erst nach dem Abstand: Ein Anlauf liest und schreibt alle Chats.
    expect(history.save(entries[0]!)).toEqual({ reason: 'storage' })
    time = 10_000
    expect(history.save(entries[0]!)).toEqual({ value: true })
    expect(entriesOf(data)).toEqual(expect.arrayContaining(entries))
  })

  it('nennt einen alten Bestand, den niemand lesen kann, und schreibt nichts', () => {
    const data = nativeAppData()
    data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [{}] }))
    const update = vi.spyOn(data, 'update')
    const history = memoryHistory(data)
    expect(history.load()).toEqual({ reason: 'corrupt' })
    expect(history.save(chat(0, 1))).toEqual({ reason: 'corrupt' })
    expect(update).not.toHaveBeenCalled()
  })
})
