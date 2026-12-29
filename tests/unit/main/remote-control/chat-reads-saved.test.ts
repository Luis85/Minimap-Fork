/** Was ungelesen ist, bleibt es auch, wenn der Verlauf gespeichert und wieder gelesen wurde (remote-control/371). */
import { expect, it } from 'vitest'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { createChatReads } from '@src/main/device-sessions/chat-reads'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { answer, chat } from '../adapters/app-data/native-history.testutil'

it('bleibt ungelesen, was nach dem Hinsehen dazukam', () => {
  const entry = chat(0, 1)
  for (const piece of ['a', 'b', 'c', 'd']) answer(entry, piece)
  const { conversation } = entry
  const sequence = conversation.snapshot.sequence + 1
  // Erst eine weitere Runde macht die erste fertig: Dann fasst die Datei ihre Stücke zusammen.
  conversation.history.push({
    commandId: 'danach',
    prompt: 'Und dann?',
    events: [{ ...conversation.history[0]!.events[0]!, sequence, text: 'Fertig' } as never]
  })
  conversation.snapshot = { ...conversation.snapshot, sequence }
  const data = nativeAppData()
  expect(jsonNativeHistory(data).replace([entry])).toEqual({ value: true })
  const read = jsonNativeHistory(data).load()
  if ('reason' in read) throw Error(read.reason)
  const reads = createChatReads({ since: () => 0, of: () => 3, mark: () => true })
  for (const one of [entry, read.value[0]!]) {
    one.conversation.history.pop()
    expect(reads.isUnread(one)).toBe(true)
  }
})
