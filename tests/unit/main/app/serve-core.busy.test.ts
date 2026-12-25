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
  const on = {
    line: (_line: string): void => {},
    end: (): void => {},
    signal: (_signal: 'stop' | 'hangup'): void => {}
  }
  const shell = { whenReady: async () => {} } as Partial<AppShell<AppIpcEvent>> as AppShell<AppIpcEvent>
  serveCore({} as AppParts, shell, {
    onLine: (listener) => void (on.line = listener),
    onEnd: (listener) => void (on.end = listener),
    onSignal: (listener) => void (on.signal = listener),
    say: (line) => void said.push(line)
  })
  const run = compose.mock.lastCall?.[2] as ServeRun
  const stop = vi.fn(() => false)
  run.ready({ stop, serverOn: true })
  run.doorChanged({ state: 'open' })
  said.length = 0
  return { said, on, stop, run }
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

it('ein Signal zählt wie Strg+C: Er sagt jedes Mal, dass noch etwas läuft', async () => {
  const { said, on, stop } = core()
  await Promise.resolve()
  on.signal('stop')
  on.signal('stop')
  vi.advanceTimersByTime(60_000)
  expect(said).toEqual(['{"event":"busy"}', '{"event":"busy"}'])
  expect(stop).toHaveBeenCalledTimes(2)
})

it('SIGHUP zählt wie das Ende der CLI: Er läuft weiter, bis nichts mehr hält, und antwortet ihr noch', async () => {
  const { said, on, stop } = core()
  await Promise.resolve()
  on.signal('hangup')
  vi.advanceTimersByTime(3_000)
  expect(stop).toHaveBeenCalledTimes(4)
  expect(said).toEqual([])
  on.line('stop')
  expect(said).toEqual(['{"event":"busy"}'])
  stop.mockReturnValue(true)
  vi.advanceTimersByTime(60_000)
  expect(stop).toHaveBeenCalledTimes(6)
})

it('ist die CLI fort, sagt er auch auf ein Signal nichts mehr', async () => {
  const { said, on, stop } = core()
  await Promise.resolve()
  on.end()
  on.signal('stop')
  expect(stop).toHaveBeenCalledTimes(2)
  expect(said).toEqual([])
})

it('übernimmt ein fremdes Beenden, solange etwas läuft und kein Fenster zu sehen ist', () => {
  const { said, stop, run } = core()
  expect(run.quitAsked({ quiet: true, visible: false })).toBe(false)
  expect(run.quitAsked({ quiet: false, visible: true })).toBe(false)
  expect(run.quitAsked({ quiet: false, visible: false })).toBe(true)
  // Nicht im Ereignis selbst: Electron überginge ein `app.quit()` darin.
  expect(stop).not.toHaveBeenCalled()
  vi.advanceTimersByTime(0)
  expect(stop).toHaveBeenCalledOnce()
  expect(said).toEqual(['{"event":"busy"}'])
})
