/** Die Zeilen am Ende eines Chats und ihre Übernahme in die ganze Datei (remote-control/375). */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { conversation, storedConversation } from '@src/shared/contract/native'
import { apply, changeOf, headOfEnd, knownOf, type Raw } from '@src/main/adapters/app-data/chat-line'
import { chatName, idOf, readChat, wholeParts } from '@src/main/adapters/app-data/chat-text'
import { chat } from './native-history.testutil'

it('lässt den Hinweis auf fehlende Quellen in beiden Teilen des Journals weg und behält ihn in der Anzeige', () => {
  const empty = chat(0, 0)
  const entry = chat(0, 2)
  const before = knownOf(empty)
  const whole = () => [...wholeParts(entry, 1)()].join('')
  const end = () => changeOf(entry, knownOf(entry), before, 1)
  const expected = whole()
  const line = end()
  expect(line).toBeDefined()
  for (const turn of entry.conversation.history) turn.contextOmitted = true
  expect(v.is(conversation, entry.conversation)).toBe(true)
  expect(v.is(storedConversation, entry.conversation)).toBe(false)
  expect(whole()).toBe(expected)
  expect(end()).toBe(line)
  const id = idOf(entry)
  const name = chatName(id)
  const start = [...wholeParts(empty, 0)()].join('')
  for (const read of [readChat(name, whole(), {}), readChat(name, start, { 1: headOfEnd(id) + end() })]) {
    expect(read).toMatchObject({ value: { isCut: false, entry: chat(0, 2) } })
    expect(read).not.toHaveProperty('value.entry.conversation.history.0.contextOmitted')
  }
  expect(entry.conversation.history.map((turn) => turn.contextOmitted)).toEqual([true, true])
})

it('trägt auch hunderttausend Zeilen eines Laufs ein, ohne je Zeile alles Bisherige zu kopieren', () => {
  const entry: Raw = {
    conversation: { snapshot: { sessionId: 's' }, history: [{ commandId: 'c', events: ['erstes'] }] }
  }
  const lines = Array.from({ length: 100_000 }, (_, index) => ({ n: index + 1, turns: [{ id: 'c', events: [index] }] }))
  const begun = performance.now()
  apply(entry, lines)
  // Mit einer Kopie je Zeile dauerte es über zehn Sekunden, so sind es Bruchteile einer Sekunde.
  expect(performance.now() - begun).toBeLessThan(3_000)
  const { events } = entry.conversation.history[0]!
  expect(events).toHaveLength(100_001)
  expect([events[0], events[1], events.at(-1)]).toEqual(['erstes', 0, 99_999])
})
