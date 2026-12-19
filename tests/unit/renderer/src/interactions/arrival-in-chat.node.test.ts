// native-agent-sessions/47: Eine neu eingetroffene Seite einer nativen Session bleibt im Gespräch; die Seite
// „Entscheidungen“ öffnet sich dafür nicht (E4: Die Großansicht ist freiwillig).
import { expect, it } from 'vitest'
import { opensOnArrival, type ArrivalContext } from '@src/renderer/src/interactions/decision-list'
import type { FrameItem } from '@src/shared/interactions/frame'
import { sid } from '@tests/fakes/session-id'

const item: FrameItem = {
  interactionId: 'i1',
  version: 1,
  sessionId: sid('s1'),
  state: 'pending',
  question: { id: 'q', options: [{ id: 'a', label: 'A' }] }
}
const quiet: ArrivalContext = {
  activeSession: sid('s1'),
  typing: false,
  composing: false,
  selecting: false,
  dialog: false
}

it('öffnet die Seite für eine Terminal-Session wie bisher, für eine native Session nicht', () => {
  expect(opensOnArrival(item, quiet)).toBe(true)
  expect(opensOnArrival(item, { ...quiet, inChat: true })).toBe(false)
})
