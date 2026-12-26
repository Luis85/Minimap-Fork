import { expect, it } from 'vitest'
import { coreEventLine, readCoreEvent, type CoreEvent } from '@src/shared/agent-api/core-events'

it.each<CoreEvent>([
  { event: 'ready', server: 'on' },
  { event: 'closed', reason: 'file-failed' },
  { event: 'busy', reason: 'window-open' }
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
