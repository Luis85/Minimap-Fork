/**
 * Der Kern ohne Fenster, während etwas läuft (agenten-zugriff/32): Er beendet nichts still und fragt nicht in einem
 * Dialog, den niemand sieht. Der Zusammenbau ist ersetzt; ob etwas läuft, sagt der Test.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import { serveCore } from '@src/main/app/serve-core'
import type { ServeRun } from '@src/main/app/serve-run'
import type { AppShell } from '@src/main/ports/app-shell'
import type { AppIpcEvent } from '@src/main/ipc/sender'

const compose = vi.hoisted(() => vi.fn((_parts: unknown, _shell: unknown, _run: unknown) => ({ dispose() {} })))
vi.mock('@src/main/app/compose', () => ({ compose }))

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function core() {
  const said: string[] = []
  const on = { line: (_line: string): void => {}, end: (): void => {} }
  serveCore({} as AppParts, {} as AppShell<AppIpcEvent>, {
    onLine: (listener) => void (on.line = listener),
    onEnd: (listener) => void (on.end = listener),
    onSignal: () => {},
    say: (line) => void said.push(line)
  })
  const run = compose.mock.lastCall?.[2] as ServeRun
  const stop = vi.fn(() => false)
  run.ready({ stop, serverOn: true })
  run.doorChanged({ state: 'open' })
  said.length = 0
  return { said, on, stop }
}

it('meldet auf jedes stop, dass noch etwas läuft, und läuft weiter', () => {
  const { said, on, stop } = core()
  on.line('stop')
  on.line('stop')
  vi.advanceTimersByTime(60_000)
  expect(said).toEqual(['{"event":"busy"}', '{"event":"busy"}'])
  expect(stop).toHaveBeenCalledTimes(2)
})

it('ist die CLI fort, endet er, sobald nichts mehr läuft', () => {
  const { said, on, stop } = core()
  on.end()
  vi.advanceTimersByTime(3_000)
  expect(stop).toHaveBeenCalledTimes(4)
  stop.mockReturnValue(true)
  vi.advanceTimersByTime(60_000)
  expect(stop).toHaveBeenCalledTimes(5)
  expect(said).toEqual([])
})
