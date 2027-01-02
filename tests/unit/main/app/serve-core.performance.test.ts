/** Das Leistungsprotokoll am Kern (remote-control/516): nur das Terminal schaltet es, und ohne Terminal endet es. */
import { expect, it, vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import type { ServeRun } from '@src/main/app/serve-run'
import type { AppIpcEvent } from '@src/main/ipc/sender'
import type { AppShell } from '@src/main/ports/app-shell'
import { performanceOrderLine } from '@src/shared/agent-api/core-events'

const compose = vi.hoisted(() => vi.fn((..._parts: unknown[]) => ({ dispose() {} })))
vi.mock('@src/main/app/compose', () => ({ compose }))
const { serveCore } = await import('@src/main/app/serve-core')

it('schaltet erst ab „bereit“, sagt den Stand und endet mit dem Terminal', () => {
  const said: string[] = []
  const on = { line: (_line: string): void => {}, end: (): void => {} }
  const shell = { whenReady: async () => {} } as Partial<AppShell<AppIpcEvent>> as AppShell<AppIpcEvent>
  serveCore({} as AppParts, shell, {
    onLine: (listener) => void (on.line = listener),
    onEnd: (listener) => void (on.end = listener),
    onSignal: () => {},
    say: (line) => void said.push(line)
  })
  const run = compose.mock.lastCall?.[2] as ServeRun
  const turn = vi.fn()
  on.line(performanceOrderLine(true))
  expect(said).toEqual([])
  const files = { log: '/logs/main.log', performance: '/logs/performance.log', events: '/events' }
  run.ready({
    sessionEnd: vi.fn(),
    held: { now: () => 'session-running', by: async () => 'session-running' },
    end: vi.fn(),
    serverOn: true,
    files,
    performanceLog: { turn },
    requests: { watch() {}, answer: () => 'gone' }
  })
  run.doorChanged({ state: 'open' })
  expect(said.splice(0)).toEqual([JSON.stringify({ event: 'ready', server: 'on', files })])
  on.line(performanceOrderLine(true))
  on.line(performanceOrderLine(false))
  on.line('{"performance":"immer"}')
  expect(turn.mock.calls).toEqual([[true], [false]])
  expect(said).toEqual(['{"event":"performance-log","on":true}', '{"event":"performance-log","on":false}'])
  on.end()
  expect(turn).toHaveBeenLastCalledWith(false)
})
