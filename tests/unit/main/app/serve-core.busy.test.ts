/**
 * Der Kern ohne Fenster, während ihn etwas hält (agenten-zugriff/32, 33, E263): Er beendet nichts still und fragt nicht
 * in einem Dialog, den niemand sieht. Der Zusammenbau ist ersetzt; was hält, sagt der Test.
 */
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import { FORCE_WITHIN_MS, serveCore } from '@src/main/app/serve-core'
import type { ServeRun } from '@src/main/app/serve-run'
import type { AppShell } from '@src/main/ports/app-shell'
import type { AppIpcEvent } from '@src/main/ipc/sender'
import type { CoreHeldReason } from '@src/shared/agent-api/own-commands'
import { deferred } from '@tests/support/deferred'

const compose = vi.hoisted(() => vi.fn((_parts: unknown, _shell: unknown, _run: unknown) => ({ dispose() {} })))
vi.mock('@src/main/app/compose', () => ({ compose }))

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

/** `held` steht ohne Warten fest wie ein offenes Fenster; `later` erst nach der ganzen Prüfung wie eine Session. */
function core({
  ready = true,
  service,
  confirmLogout
}: { ready?: boolean; service?: EventEmitter; confirmLogout?: (reason: CoreHeldReason) => Promise<boolean> } = {}) {
  const said: string[] = []
  const on = {
    line: (_line: string): void => {},
    end: (): void => {},
    signal: (_signal: 'stop' | 'hangup'): void => {}
  }
  const shell = { whenReady: async () => {} } as Partial<AppShell<AppIpcEvent>> as AppShell<AppIpcEvent>
  serveCore(
    {} as AppParts,
    shell,
    {
      onLine: (listener) => void (on.line = listener),
      onEnd: (listener) => void (on.end = listener),
      onSignal: (listener) => void (on.signal = listener),
      say: (line) => void said.push(line)
    },
    [],
    service
  )
  const run = compose.mock.lastCall?.[2] as ServeRun
  const state = {
    held: 'session-running' as CoreHeldReason | undefined,
    later: undefined as CoreHeldReason | undefined
  }
  /** Wie `quitFlow.end`; `cancelled` ruft der Ablauf, wenn Electron dieses Ende abbricht. */
  const end = vi.fn((_cancelled: () => void) => {})
  const now = vi.fn(() => state.held)
  /** `old`: was ein vorhandener Stand der Sessions sagt, falls er vom frischen abweicht. */
  const old: { reason?: CoreHeldReason | undefined } = {}
  const by = vi.fn(
    async ({ fresh = true } = {}) => state.held ?? (!fresh && 'reason' in old ? old.reason : state.later)
  )
  const sessionEnd = vi.fn()
  const start = () => {
    run.ready({
      ...(confirmLogout && { confirmLogout }),
      held: { now, by },
      end,
      sessionEnd,
      serverOn: true,
      files: { log: '/logs/main.log', performance: '/logs/performance.log', events: '/events' },
      performanceLog: { turn: vi.fn() },
      requests: { watch() {}, answer: () => 'gone' }
    })
    run.doorChanged({ state: 'open' })
    said.length = 0
  }
  if (ready) start()
  return { said, on, state, old, end, sessionEnd, by, run, start }
}

const flush = () => vi.advanceTimersByTimeAsync(0)
const busy = (reason: CoreHeldReason) => JSON.stringify({ event: 'busy', reason })

const reasons = [
  'session-running',
  'program-running',
  'work-running',
  'unsaved-changes',
  'not-checked',
  'window-open'
] as const satisfies CoreHeldReason[]

describe('Anhalten des Linux-Dienstes', () => {
  it.each(['CLI', 'Kern', 'beide'])('SIGTERM an %s reicht, ohne Arbeit und mit Arbeit genau einmal', async (way) => {
    for (const held of [undefined, 'session-running', 'unsaved-changes'] as const) {
      const service = new EventEmitter()
      const { state, on, sessionEnd, said } = core({ service })
      state.held = held
      await flush()
      if (way !== 'Kern') on.line('service-stop')
      if (way !== 'CLI') {
        service.emit('SIGTERM')
        on.signal('stop')
      }
      await flush()
      expect(sessionEnd).toHaveBeenCalledOnce()
      expect(said).toEqual([JSON.stringify({ event: 'service-ending', reason: held })])
    }
  })
  it('auch wenn die Auskunft scheitert, endet der Dienst', async () => {
    const { state, by, on, sessionEnd, said } = core({ service: new EventEmitter() })
    state.held = undefined
    by.mockRejectedValue(new Error('Auskunft fehlt'))
    on.line('service-stop')
    await flush()
    expect(sessionEnd).toHaveBeenCalledOnce()
    expect(said).toEqual([JSON.stringify({ event: 'service-ending', reason: 'not-checked' })])
  })
  it('überholt ein von Electron abgebrochenes Beenden', async () => {
    const { state, on, end, sessionEnd } = core({ service: new EventEmitter() })
    state.held = undefined
    on.line('stop')
    await flush()
    end.mock.calls[0]![0]()
    on.line('service-stop')
    await flush()
    expect(sessionEnd).toHaveBeenCalledOnce()
  })
  it('im Terminal gilt die Dienstzeile nicht', async () => {
    const { on, end, said } = core()
    on.line('service-stop')
    await flush()
    expect(end).not.toHaveBeenCalled()
    expect(said).toEqual([])
  })
  it('schließt nach einer frühen Anforderung die Tür nach dem Öffnen', async () => {
    const { on, sessionEnd, start } = core({ service: new EventEmitter(), ready: false })
    on.line('service-stop')
    expect(sessionEnd).not.toHaveBeenCalled()
    start()
    await flush()
    expect(sessionEnd).toHaveBeenCalledOnce()
  })
})

it.each([true, false])('macOS beendet eine laufende Session nur auf Wunsch (%s)', async (allowed) => {
  const confirmLogout = vi.fn(async () => allowed)
  const { run, end } = core({ confirmLogout })
  expect(run.quitAsked({ quiet: false, visible: false })).toBe(true)
  await flush()
  expect(confirmLogout).toHaveBeenCalledExactlyOnceWith('session-running')
  expect(end).toHaveBeenCalledTimes(Number(allowed))
})
it('macOS fragt bei freiem Kern auch nach der Prüfung nicht', async () => {
  const confirmLogout = vi.fn(async () => false)
  const { state, run, end } = core({ confirmLogout })
  state.held = undefined
  expect(run.quitAsked({ quiet: false, visible: false })).toBe(true)
  await flush()
  expect(confirmLogout).not.toHaveBeenCalled()
  expect(end).toHaveBeenCalledOnce()
})

it.each(reasons)('%s: Strg+C, ein Signal und minimap stop nennen den Grund, und er läuft weiter', async (reason) => {
  const { said, on, state, end, run } = core()
  state.held = undefined
  state.later = reason
  await flush()
  on.line('stop')
  await vi.advanceTimersByTimeAsync(60_000)
  expect(said).toEqual([busy(reason)])
  on.signal('stop')
  await vi.advanceTimersByTimeAsync(60_000)
  expect(said).toEqual([busy(reason), busy(reason)])
  expect(await run.stopAsked()).toEqual({ reason })
  await vi.advanceTimersByTimeAsync(60_000)
  expect(end).not.toHaveBeenCalled()
})

describe.each([
  ['das Ende der Eingabe', (on: ReturnType<typeof core>['on']) => on.end()],
  ['SIGHUP', (on: ReturnType<typeof core>['on']) => on.signal('hangup')]
])('geschlossenes Terminal: %s', (_way, close) => {
  it.each(reasons)(
    '%s: Er sagt nichts, läuft weiter und endet von selbst, sobald ihn nichts mehr hält',
    async (reason) => {
      const { said, on, state, end } = core()
      state.held = undefined
      state.later = reason
      await flush()
      close(on)
      await vi.advanceTimersByTimeAsync(60_000)
      expect(end).not.toHaveBeenCalled()
      state.later = undefined
      await vi.advanceTimersByTimeAsync(1_000)
      expect(end).toHaveBeenCalledOnce()
      expect(said).toEqual([])
    }
  )
})

it('ein zweites Strg+C binnen fünf Sekunden beendet ihn trotzdem', async () => {
  const { on, end } = core()
  on.line('stop')
  await vi.advanceTimersByTimeAsync(FORCE_WITHIN_MS - 100)
  expect(end).not.toHaveBeenCalled()
  on.line('stop')
  expect(end).toHaveBeenCalledOnce()
})

it('nach fünf Sekunden zählt das nächste Strg+C wieder als erstes', async () => {
  const { said, on, end } = core()
  on.line('stop')
  await vi.advanceTimersByTimeAsync(FORCE_WITHIN_MS + 100)
  on.line('stop')
  await flush()
  expect(end).not.toHaveBeenCalled()
  expect(said).toEqual([busy('session-running'), busy('session-running')])
  await vi.advanceTimersByTimeAsync(1_000)
  on.line('stop')
  expect(end).toHaveBeenCalledOnce()
})

it('das zweite Strg+C wartet nicht auf die Prüfung des ersten, und die sagt danach nichts mehr', async () => {
  const { said, on, end, by } = core()
  await flush()
  const checked = deferred<CoreHeldReason | undefined>()
  by.mockReturnValueOnce(checked.promise)
  on.line('stop')
  on.signal('stop')
  expect(end).toHaveBeenCalledOnce()
  checked.resolve('session-running')
  await flush()
  expect(said).toEqual([])
})

it('Strg+C vor „bereit“ gilt danach: einmal als Bitte, zweimal als Ende', async () => {
  const once = core({ ready: false })
  once.on.line('stop')
  once.start()
  await flush()
  expect(once.said).toEqual([busy('session-running')])
  const twice = core({ ready: false })
  twice.on.line('stop')
  twice.on.line('stop')
  expect(twice.end).not.toHaveBeenCalled()
  twice.start()
  expect(twice.end).toHaveBeenCalledOnce()
})

it('ist die CLI fort, endet er, sobald ihn nichts mehr hält', async () => {
  const { said, on, end, state } = core()
  on.end()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(end).not.toHaveBeenCalled()
  state.held = undefined
  state.later = 'unsaved-changes'
  await vi.advanceTimersByTimeAsync(60_000)
  expect(end).not.toHaveBeenCalled()
  state.later = undefined
  await vi.advanceTimersByTimeAsync(1_000)
  expect(end).toHaveBeenCalledOnce()
  expect(said).toEqual([])
})

it('liest beim Warten nicht jedes Mal alles neu und endet nie auf einem alten Stand (KERN33-11)', async () => {
  const { on, end, by, state, old } = core()
  await flush()
  state.held = undefined
  state.later = 'session-running'
  by.mockClear()
  on.end()
  await vi.advanceTimersByTimeAsync(10_000)
  expect(by.mock.calls.length).toBeGreaterThan(5)
  expect(by.mock.calls.every(([options]) => options?.fresh === false)).toBe(true)
  // Der vorhandene Stand sagt „nichts“, der frische nicht.
  old.reason = undefined
  await vi.advanceTimersByTimeAsync(10_000)
  expect(end).not.toHaveBeenCalled()
  state.later = undefined
  by.mockClear()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(end).toHaveBeenCalledOnce()
  expect(by.mock.lastCall?.[0]?.fresh ?? true).toBe(true)
})

it('hält ihn nichts, endet er mit dem Terminal sofort', async () => {
  const { on, end, state } = core()
  state.held = undefined
  on.end()
  await flush()
  expect(end).toHaveBeenCalledOnce()
})

it('SIGHUP zählt wie das Ende der CLI, antwortet ihr aber noch', async () => {
  const { said, on, end, state } = core()
  await flush()
  on.signal('hangup')
  await vi.advanceTimersByTimeAsync(3_000)
  expect(end).not.toHaveBeenCalled()
  expect(said).toEqual([])
  on.line('stop')
  await flush()
  expect(said).toEqual([busy('session-running')])
  state.held = undefined
  await vi.advanceTimersByTimeAsync(1_000)
  expect(end).toHaveBeenCalledOnce()
})

it('ist die CLI fort, sagt er auch auf ein Signal nichts mehr; das zweite beendet ihn', async () => {
  const { said, on, end } = core()
  await flush()
  on.end()
  on.signal('stop')
  await flush()
  expect(end).not.toHaveBeenCalled()
  on.signal('stop')
  expect(end).toHaveBeenCalledOnce()
  expect(said).toEqual([])
})

it('übernimmt ein fremdes Beenden, solange etwas läuft und kein Fenster offen ist, und lässt sich nie zwingen', async () => {
  const { said, end, run } = core()
  expect(run.quitAsked({ quiet: true, visible: false })).toBe(false)
  expect(run.quitAsked({ quiet: false, visible: true })).toBe(false)
  expect(run.quitAsked({ quiet: false, visible: false })).toBe(true)
  await vi.advanceTimersByTimeAsync(0)
  expect(said).toEqual([busy('session-running')])
  expect(run.quitAsked({ quiet: false, visible: false })).toBe(true)
  await vi.advanceTimersByTimeAsync(0)
  expect(end).not.toHaveBeenCalled()
})

it('beginnt etwas, während er noch prüft, endet er nicht', async () => {
  const { said, on, end, by, state } = core()
  state.held = undefined
  const checked = deferred<CoreHeldReason | undefined>()
  by.mockReturnValueOnce(checked.promise)
  on.line('stop')
  state.held = 'window-open'
  checked.resolve(undefined)
  await flush()
  expect(end).not.toHaveBeenCalled()
  expect(said).toEqual([busy('window-open')])
})

it('ist erst mit der Tür bereit; vorher öffnet activate kein Fenster', () => {
  const { run, start } = core({ ready: false })
  expect(run.isReady()).toBe(false)
  start()
  expect(run.isReady()).toBe(true)
})

describe('minimap stop an der Tür', () => {
  it('startet der Kern noch, sagt er das', async () => {
    const { run, end } = core({ ready: false })
    expect(await run.stopAsked()).toEqual({ reason: 'start-pending' })
    expect(end).not.toHaveBeenCalled()
  })

  it('endet erst, wenn der Fragende die Antwort hat', async () => {
    const { run, end, state } = core()
    state.held = undefined
    const gone = new AbortController()
    expect(await run.stopAsked(gone.signal)).toEqual({ ok: true })
    expect(end).not.toHaveBeenCalled()
    gone.abort()
    expect(end).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(end).toHaveBeenCalledOnce()
  })

  it('bleibt der Fragende da, wartet er nur kurz', async () => {
    const { run, end, state } = core()
    state.held = undefined
    await run.stopAsked(new AbortController().signal)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(end).toHaveBeenCalledOnce()
  })

  it('ist der Fragende schon fort oder begann danach etwas, endet nichts', async () => {
    const { run, end, state } = core()
    state.held = undefined
    await run.stopAsked(AbortSignal.abort())
    await vi.advanceTimersByTimeAsync(60_000)
    expect(await run.stopAsked()).toEqual({ ok: true })
    state.held = 'session-running'
    await vi.advanceTimersByTimeAsync(60_000)
    expect(end).not.toHaveBeenCalled()
  })

  it('zweimal kurz nacheinander setzt es nichts durch', async () => {
    const { run, end } = core()
    await run.stopAsked()
    await run.stopAsked()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(end).not.toHaveBeenCalled()
  })
})

describe('bricht Electron das Ende ab, gilt danach alles wie vorher (KERN33-5)', () => {
  /** Ein Kern, dessen Ende Electron eben abbrach; seitdem läuft eine Session. */
  async function aborted(begin: (on: ReturnType<typeof core>['on']) => void) {
    const running = core()
    running.state.held = undefined
    begin(running.on)
    await flush()
    expect(running.end).toHaveBeenCalledOnce()
    const cancelled = running.end.mock.lastCall?.[0]
    // So lange wartet der Ablauf auf Electron (`allowedLimitMs`).
    await vi.advanceTimersByTimeAsync(10_000)
    running.end.mockClear()
    running.state.held = 'session-running'
    cancelled?.()
    return running
  }

  it('Strg+C und minimap stop nennen den Grund, erst ein zweites Strg+C beendet ihn', async () => {
    const { on, end, said, run } = await aborted((on) => on.line('stop'))
    expect(await run.stopAsked()).toEqual({ reason: 'session-running' })
    on.line('stop')
    await flush()
    expect(end).not.toHaveBeenCalled()
    expect(said).toEqual([busy('session-running')])
    on.line('stop')
    expect(end).toHaveBeenCalledOnce()
  })

  it('minimap stop wirkt wieder, sobald ihn nichts mehr hält', async () => {
    const { end, run, state } = await aborted((on) => on.line('stop'))
    state.held = undefined
    expect(await run.stopAsked()).toEqual({ ok: true })
    await vi.advanceTimersByTimeAsync(1_000)
    expect(end).toHaveBeenCalledOnce()
  })

  it('ohne Terminal versucht er es weiter, sobald ihn nichts mehr hält', async () => {
    const { end, state } = await aborted((on) => on.end())
    await vi.advanceTimersByTimeAsync(10_000)
    expect(end).not.toHaveBeenCalled()
    state.held = undefined
    await vi.advanceTimersByTimeAsync(1_000)
    expect(end).toHaveBeenCalledOnce()
  })
})

it('prüft nach Terminalende auch eine bisher ungeprüfte Eingabe im Tray', async () => {
  const { on, end, state, by } = core()
  state.held = 'not-checked'
  by.mockImplementationOnce(async () => {
    state.held = undefined
    return undefined
  })
  on.end()
  await flush()
  expect(by).toHaveBeenCalledWith({ fresh: false })
  expect(end).toHaveBeenCalledOnce()
})
