import { expect, it } from 'vitest'
import { jsonChatReads } from '@src/main/adapters/app-data/chat-reads'
import { APP_FILES } from '@src/main/ports/app-data'
import { memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'

const [A, B] = [sid('a'), sid('b')]

it('merkt sich beim ersten Lesen den Anfang und je Chat die letzte Stelle, auch über einen Neustart', () => {
  const { appData } = memoryAppData()
  const reads = jsonChatReads(appData, () => 50)
  expect([reads.since(), reads.of(A)]).toEqual([50, undefined])
  expect(reads.mark(A, 7)).toBe(true)
  const again = jsonChatReads(appData, () => 900)
  expect([again.since(), again.of(A), again.of(B)]).toEqual([50, 7, undefined])
})

it('hält Unlesbares für keinen Stand: Dann gilt alles Vorhandene als gelesen', () => {
  const { appData } = memoryAppData({ [APP_FILES.chatReads]: { [A]: 'sieben', [B]: 3 } })
  const reads = jsonChatReads(appData, () => 50)
  expect([reads.since(), reads.of(A), reads.of(B)]).toEqual([50, undefined, 3])
})

it('sagt, wenn es sich nicht speichern lässt, und behält den alten Stand', () => {
  const { appData } = memoryAppData()
  const reads = jsonChatReads({ ...appData, setKey: () => ({ ok: false, reason: 'io' }) }, () => 50)
  expect([reads.mark(A, 7), reads.of(A)]).toEqual([false, undefined])
})
