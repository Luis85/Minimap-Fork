/** Das Ende eines Chats aus einem sehr langen Lauf (remote-control/375). */
import { expect, it } from 'vitest'
import { apply, type Raw } from '@src/main/adapters/app-data/chat-line'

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
