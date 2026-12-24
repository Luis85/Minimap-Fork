import { expect, it } from 'vitest'
import { createReads } from '@src/main/pull-requests/reads'

const open = () => new AbortController().signal
const untilEnd = (signal: AbortSignal) =>
  new Promise<string>((resolve) => signal.addEventListener('abort', () => resolve('abgebrochen')))

it('bricht mit einem neuen Abruf nur den vorigen desselben Schlüssels ab', async () => {
  const reads = createReads()
  const first = reads.run('details 1', open(), untilEnd)
  const other = reads.run('details 2', open(), untilEnd)
  const second = reads.run('details 1', open(), untilEnd)
  expect(await first).toBe('abgebrochen')
  // Der beendete erste Abruf nimmt dem zweiten nicht den Platz.
  reads.cancel('details 1')
  expect(await second).toBe('abgebrochen')
  reads.dispose()
  expect(await other).toBe('abgebrochen')
})

it('endet mit dem Fenster', async () => {
  const window = new AbortController()
  const read = createReads().run('abgleich 1', window.signal, untilEnd)
  window.abort()
  expect(await read).toBe('abgebrochen')
})
