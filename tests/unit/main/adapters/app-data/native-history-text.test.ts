/** Fertige Antworten stehen in der Datei in zwei Stücken (remote-control/371). */
import { expect, it } from 'vitest'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { createChatReads } from '@src/main/device-sessions/chat-reads'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { chatHistory } from '@src/shared/remote/chat-history'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { answer, chat, lastTexts } from './native-history.testutil'

/** Ein Chat, dessen erste Runde in vielen Stücken kam und auf die eine weitere folgte. */
function streamed(pieces: string[]): NativeEntry {
  const entry = chat(0, 1)
  for (const piece of pieces) answer(entry, piece)
  const { conversation } = entry
  const sequence = conversation.snapshot.sequence + 1
  conversation.history[0]!.observed = { 1: 5 }
  conversation.history.push({
    commandId: 'danach',
    prompt: 'Und dann?',
    events: [{ ...conversation.history[0]!.events[0]!, sequence, text: 'Fertig' } as never]
  })
  conversation.snapshot = { ...conversation.snapshot, sequence }
  return entry
}
function reopened(entry: NativeEntry) {
  const data = nativeAppData()
  expect(jsonNativeHistory(data).replace([entry])).toEqual({ value: true })
  const read = jsonNativeHistory(data).load()
  if ('reason' in read) throw Error(read.reason)
  const file = data.read(APP_FILES.nativeSessions)
  return { read: read.value[0]!, size: JSON.stringify(file.ok && file.value).length }
}
const numbers = (entry: NativeEntry) => entry.conversation.history[0]!.events.map(({ sequence }) => sequence)
const textOf = (entry: NativeEntry) =>
  entry.conversation.history[0]!.events.map((event) => ('text' in event ? event.text : '')).join('')

it('behält Text, erste und letzte Nummer, Zeit und Verlauf am Handy; im Speicher ändert sich nichts', () => {
  const entry = streamed(Array.from({ length: 500 }, (_, index) => ` Wort${index}`))
  const before = structuredClone(entry)
  const { read, size } = reopened(entry)
  expect(entry).toEqual(before)
  expect(numbers(read)).toEqual([1, 501])
  expect(textOf(read)).toBe(textOf(entry))
  expect(read.conversation.history[0]!.observed).toEqual({ 1: 5 })
  expect(chatHistory({ entry: read }, catalogueTexts('de'))).toEqual(chatHistory({ entry }, catalogueTexts('de')))
  expect(size).toBeLessThan(JSON.stringify(before).length / 5)
})

it('lässt die letzte Runde Stück für Stück stehen', () => {
  const entry = chat(0, 1)
  answer(entry, 'a')
  answer(entry, 'b')
  expect(lastTexts(reopened(entry).read)).toEqual(['Antwort', 'a', 'b'])
})

it('bleibt ungelesen, was nach dem Hinsehen dazukam', () => {
  const entry = streamed(['a', 'b', 'c', 'd'])
  entry.conversation.history.pop()
  const store = { since: () => 0, of: () => 3, mark: () => true }
  expect(createChatReads(store).isUnread(entry)).toBe(true)
  const { read } = reopened(streamed(['a', 'b', 'c', 'd']))
  read.conversation.history.pop()
  expect(createChatReads(store).isUnread(read)).toBe(true)
})

it('fasst nie mehr zusammen, als beim Lesen gilt', () => {
  const entry = streamed(Array.from({ length: 7 }, () => 'x'.repeat(40_000)))
  const { read } = reopened(entry)
  expect(textOf(read)).toBe(textOf(entry))
  expect(numbers(read)).toEqual([1, 4, 6, 8])
})
