/** testarchitektur/118: Ein Weckruf aus der Inbox während einer Sperre des Ordners. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { agentBench, ROOT } from './runtime-bench.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

it('verkürzt vor der Fehlermeldung die Prüffrist auch bei einer neuen Nachricht nicht', async () => {
  const bench = agentBench()
  bench.state.unsure = true
  const window = bench.runtime.environmentOpened(ROOT)
  await vi.advanceTimersByTimeAsync(500)
  bench.write('m1')
  await vi.advanceTimersByTimeAsync(2_499)
  expect(bench.log.error).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(bench.log.error.mock.calls).toEqual([['agents.halted', 'delivery-waiting']])
  window.dispose()
})

it('versucht nach gemeldeter Sperre und verbrauchten Versuchen bei einer Nachricht wieder von vorn', async () => {
  const bench = agentBench()
  bench.state.unsure = true
  const window = bench.runtime.environmentOpened(ROOT)
  await vi.advanceTimersByTimeAsync(60 * 60_000)
  expect(vi.getTimerCount()).toBe(0)
  expect(bench.log.error.mock.calls).toEqual([['agents.halted', 'delivery-waiting']])

  // Auch beim direkten Weckruf ist noch gesperrt. Erst die Wiederholung kann die Nachricht lesen.
  bench.write('m1')
  await vi.advanceTimersByTimeAsync(999)
  expect(bench.turns).toEqual([])
  bench.state.unsure = false
  await vi.advanceTimersByTimeAsync(1)
  expect(bench.turns).toHaveLength(1)
  expect(bench.log.error).toHaveBeenCalledOnce()
  window.dispose()
})
