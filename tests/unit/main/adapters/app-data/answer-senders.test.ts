/** Von wem eine noch nicht zugestellte Antwort kam (remote-control/432): Ist es nicht bekannt, gilt sie nie als vom Rechner. */
import { expect, it } from 'vitest'
import { jsonAnswerSenders } from '@src/main/adapters/app-data/answer-senders'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'

const [A, B] = [sid('a'), sid('b')]
const file = APP_FILES.answerSenders

it('merkt es je Antwort über einen Neustart, bis sie zugestellt ist', () => {
  const { appData, files } = memoryAppData()
  const senders = jsonAnswerSenders(appData)
  expect([senders.note(A, 'e1', 'handy'), senders.note(A, 'e2', undefined)]).toEqual([{ isNew: true }, { isNew: true }])
  const next = jsonAnswerSenders(appData)
  expect([next.of(A, 'e1'), next.of(A, 'e2'), next.of(A, 'e3')]).toEqual([
    { device: 'handy' },
    { device: undefined },
    { reason: 'unknown' }
  ])
  // Nach einer Übergabe fragt eine andere Session nach derselben Antwort.
  expect(next.of(B, 'e1')).toEqual({ device: 'handy' })
  next.forget(A, 'e1')
  next.forget(A, 'e2')
  expect(files.get(file)).toEqual({})
})

it('behält das erste Gerät einer Antwort', () => {
  const senders = jsonAnswerSenders(memoryAppData().appData)
  senders.note(A, 'e1', 'handy')
  expect(senders.note(A, 'e1', undefined)).toEqual({ isNew: false })
  expect(senders.of(A, 'e1')).toEqual({ device: 'handy' })
})

it('sagt, wenn es sich nicht lesen oder nicht sichern lässt', () => {
  const unread = jsonAnswerSenders(failingAppData({ read: 'io' }))
  expect([unread.of(A, 'e1'), unread.note(A, 'e1', 'handy')]).toEqual([{ reason: 'unreadable' }, { reason: 'unsaved' }])
  expect(jsonAnswerSenders(failingAppData({ write: 'io' })).note(A, 'e1', 'handy')).toEqual({ reason: 'unsaved' })
  const { appData } = memoryAppData({ [file]: { [A]: 'kein Eintrag' } })
  expect(jsonAnswerSenders(appData).of(A, 'e1')).toEqual({ reason: 'unreadable' })
})
