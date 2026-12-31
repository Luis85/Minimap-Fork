/**
 * Der Kern ohne Fenster, wenn `claude` fehlt oder nicht antwortet (agenten-zugriff/68): Strg+C und `minimap stop` nennen
 * die Ursache, und nach dem geschlossenen Terminal sucht er nicht jede Sekunde. Die Prüfung dahinter ist die echte.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import { serveCore } from '@src/main/app/serve-core'
import type { ServeRun } from '@src/main/app/serve-run'
import type { AppIpcEvent } from '@src/main/ipc/sender'
import type { AppShell } from '@src/main/ports/app-shell'
import { NOT_CHECKED_CAUSES } from '@src/shared/agent-api/own-commands'
import { ProcessTimedOut } from '@src/shared/failure'
import { agents, exits, heldCore, old, transcript, type Account } from '@tests/fakes/held-core'

const compose = vi.hoisted(() => vi.fn((_parts: unknown, _shell: unknown, _run: unknown) => ({ dispose() {} })))
vi.mock('@src/main/app/compose', () => ({ compose }))

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** Ein bereiter Kern mit einer alten Session in der offenen Umgebung, eine Minute nach dem Start. */
async function serving(first: Partial<Account>) {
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
  const chain = heldCore({ first: { sessions: [transcript(old)], ...first } })
  const end = vi.fn((_cancelled: () => void) => {})
  run.ready({
    sessionEnd: vi.fn(),
    held: chain.core,
    end,
    serverOn: true,
    files: { log: '/logs/main.log', performance: '/logs/performance.log', events: '/events' },
    performanceLog: { turn: vi.fn() },
    requests: { watch() {}, answer: () => 'gone' }
  })
  run.doorChanged({ state: 'open' })
  await vi.advanceTimersByTimeAsync(60_000)
  said.length = 0
  return { ...chain, said, on, run, end }
}

const causes = {
  'claude-not-started': { agents: exits(127) },
  'claude-no-answer': { agents: new ProcessTimedOut('Zeit') },
  'claude-unreadable': { agents: exits(1) },
  'sessions-unknown': { sessions: new Error('nicht lesbar') }
}

it.each(NOT_CHECKED_CAUSES)('%s: Strg+C und minimap stop nennen die Ursache, und er läuft weiter', async (cause) => {
  const { said, on, run, end, sessions } = await serving(causes[cause])
  on.line('stop')
  await vi.advanceTimersByTimeAsync(6_000)
  expect(said).toEqual([JSON.stringify({ event: 'busy', reason: 'not-checked', cause })])
  expect(await run.stopAsked()).toEqual({ reason: 'not-checked', cause })
  await vi.advanceTimersByTimeAsync(5_000)
  expect(end).not.toHaveBeenCalled()
  sessions.dispose()
})

describe('fehlt claude, endet er auf jedem Weg', () => {
  it.each<[string, (core: Awaited<ReturnType<typeof serving>>) => unknown]>([
    ['Strg+C', ({ on }) => on.line('stop')],
    ['minimap stop', ({ run }) => run.stopAsked()],
    ['geschlossenes Terminal', ({ on }) => on.end()]
  ])('%s', async (_way, leave) => {
    const core = await serving(causes['claude-not-started'])
    core.state.missing = true
    await leave(core)
    await vi.advanceTimersByTimeAsync(2_000)
    expect(core.end).toHaveBeenCalledOnce()
    expect(core.missing).toHaveBeenCalledOnce()
    expect(core.said).toEqual([])
    core.sessions.dispose()
  })
})

it('wartet er nach dem geschlossenen Terminal, sucht er höchstens alle 30 Sekunden und endet, sobald claude fehlt', async () => {
  const { on, end, state, missing, sessions } = await serving(causes['claude-not-started'])
  on.end()
  await vi.advanceTimersByTimeAsync(60_500)
  expect(end).not.toHaveBeenCalled()
  expect(missing.mock.calls.length).toBeGreaterThanOrEqual(2)
  expect(missing.mock.calls.length).toBeLessThanOrEqual(3)
  state.missing = true
  await vi.advanceTimersByTimeAsync(32_000)
  expect(end).toHaveBeenCalledOnce()
  sessions.dispose()
})

it('hält beim Warten etwas anderes, sucht er gar nicht', async () => {
  const { on, end, missing, sessions, state } = await serving({ ...causes['sessions-unknown'], agents: exits(127) })
  state.missing = true
  on.end()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(end).not.toHaveBeenCalled()
  expect(missing).not.toHaveBeenCalled()
  sessions.dispose()
})

it('antwortet claude wieder, endet er ohne Suche, sobald nichts läuft', async () => {
  const { on, end, missing, sessions, state } = await serving(causes['claude-no-answer'])
  on.end()
  await vi.advanceTimersByTimeAsync(10_000)
  missing.mockClear()
  state.first.agents = agents()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(end).toHaveBeenCalledOnce()
  expect(missing.mock.calls.length).toBeLessThanOrEqual(1)
  sessions.dispose()
})
