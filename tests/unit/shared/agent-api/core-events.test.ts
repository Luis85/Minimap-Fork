import { expect, it } from 'vitest'
import {
  accessAnswerLine,
  coreEventLine,
  readAccessAnswer,
  readCoreEvent,
  type CoreEvent
} from '@src/shared/agent-api/core-events'

it.each<CoreEvent>([
  { event: 'ready', server: 'on' },
  { event: 'closed', reason: 'file-failed' },
  { event: 'busy', reason: 'window-open' },
  {
    ...{ event: 'access-asked', request: 1, folder: '/projekt', level: 'control' },
    holder: { kind: 'client', id: 'c-1', name: 'Skript' }
  },
  { event: 'access-closed', request: 1 },
  { event: 'access-answered', request: 1, outcome: 'gone' },
  { event: 'access-answered', request: 1, outcome: 'not-recorded' }
])('liest, was der Kern schreibt: $event', (event) => {
  expect(readCoreEvent(coreEventLine(event))).toEqual(event)
})

it.each([
  '',
  'Warnung von Electron',
  '{"event":"ready"}',
  '{"event":"closed","reason":"fremd"}',
  '{"event":"busy"}',
  '[]'
])('überhört jede andere Zeile: %j', (line) => {
  expect(readCoreEvent(line)).toBeUndefined()
})

it('liest die Antwort der CLI und sonst nichts', () => {
  const answer = { request: 3, answer: '15m' } as const
  expect(readAccessAnswer(accessAnswerLine(answer))).toEqual(answer)
  const line = accessAnswerLine(answer)
  for (const other of ['', 'stop', '[]', `${line} `.padEnd(300), line.replace('3', '0'), line.replace('3', '1.5')])
    expect(readAccessAnswer(other), other).toBeUndefined()
})
