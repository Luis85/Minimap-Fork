import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { foreground } from '@src/main/app/autopilot-cli'
import { eventLine, reportRuns } from '@src/main/app/autopilot-report'

it('endet bei Strg+C mit 0 und gibt die Sperre frei', async () => {
  const signals = new EventEmitter()
  const dispose = vi.fn()
  const result = foreground(signals, () => ({ dispose }))
  signals.emit('SIGINT')
  expect(await result).toBe(0)
  expect(dispose).toHaveBeenCalledOnce()
  expect(signals.listenerCount('SIGTERM')).toBe(0)
})
it('meldet nur neue Ereignisse und hält die Versionsnummer in jeder JSON-Zeile', () => {
  const emit = vi.fn()
  const changed = reportRuns([], emit)
  changed({ starting: ['ticket'], runs: [] })
  changed({ starting: [], runs: [{ ticket: 'ticket', start: 1, result: 'start-failed' }] })
  changed({ starting: [], runs: [{ ticket: 'ticket', start: 1, result: 'start-failed' }] })
  expect(emit.mock.calls).toEqual([
    [{ ticket: 'ticket', event: 'picked' }],
    [{ ticket: 'ticket', event: 'result', result: 'start-failed' }]
  ])
  expect(JSON.parse(eventLine({ event: 'ready' }, true))).toEqual({ version: 1, event: 'ready' })
  expect(eventLine({ event: 'picked', ticket: 'a\nb' }, false)).toBe('abgeholt · a b')
})
