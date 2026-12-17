import type { Terminal } from '@xterm/xterm'
import type { SessionId } from '@src/shared/brands'
import { describe, expect, it, vi } from 'vitest'
import { useSessionAttach, type AttachServices } from '@src/renderer/src/composables/use-session-attach'
import type { PtyExit } from '@src/shared/terminal'

type Listener<T> = (value: T) => void

function setup(options: { shown?: boolean; attach?: unknown } = {}) {
  const calls: string[] = []
  const listeners = {
    data: undefined as Listener<{ data: string; connection: number }> | undefined,
    exit: undefined as Listener<{ exit: PtyExit; connection: number }> | undefined
  }
  const terminal = {
    cols: 100,
    rows: 30,
    written: [] as string[],
    write(data: string, done?: () => void) {
      this.written.push(data)
      done?.()
    },
    buffer: { active: { length: 0, getLine: () => undefined } }
  }
  const store = {
    buildStarted: vi.fn(() => calls.push('buildStarted')),
    turnKey: vi.fn(() => (calls.push('turnKey'), 'zug')),
    attempts: new Map<string, number>(),
    connections: {
      open: vi.fn(() => (calls.push('open'), 7)),
      current: vi.fn((item: { connection: number }) => item.connection === 7),
      close: vi.fn(() => calls.push('close'))
    },
    buildProgress: vi.fn(),
    attachTurn: vi.fn(async () => undefined),
    attachDone: vi.fn(() => calls.push('attachDone')),
    guardFocusOrder: vi.fn((wanted: () => boolean) => wanted),
    detach: vi.fn(() => calls.push('detach')),
    leaveToOtherWindow: vi.fn(async () => undefined),
    fail: vi.fn(),
    buildEnded: vi.fn(() => calls.push('buildEnded'))
  }
  const pty = {
    attach: vi.fn(async () => options.attach ?? { ok: true, attached: true }),
    resize: vi.fn(),
    onData: vi.fn(
      (_id: string, next: NonNullable<typeof listeners.data>) => ((listeners.data = next), () => undefined)
    ),
    onReadScreen: vi.fn(() => () => undefined),
    onExit: vi.fn(
      (_id: string, next: NonNullable<typeof listeners.exit>) => ((listeners.exit = next), () => undefined)
    ),
    sendScreen: vi.fn()
  }
  const fit = vi.fn()
  const session = useSessionAttach(
    {
      sessionId: 's1' as SessionId,
      terminal: terminal as unknown as Terminal,
      shown: () => options.shown ?? true,
      sizing: {},
      host: () => undefined,
      fit,
      stateChanged: () => calls.push('stateChanged'),
      intent: () => () => true,
      covered: () => false
    },
    { store, terminal: pty } as unknown as AttachServices
  )
  return { session, store, pty, terminal, fit, calls, listeners }
}

describe('useSessionAttach (claude attach für das Terminal einer Session)', () => {
  it('meldet den Aufbau an, wartet auf seinen Zug und hängt mit der Größe des Terminals an', async () => {
    const { session, store, pty, fit, calls } = setup()
    expect(calls).toEqual(['buildStarted', 'turnKey', 'open'])
    await session.attach()
    expect(store.buildProgress).toHaveBeenCalledWith('s1', 'turn', 0)
    expect(pty.attach).toHaveBeenCalledWith({ sessionId: 's1', connection: 7, size: { cols: 100, rows: 30 } })
    expect(fit).toHaveBeenCalled()
    session.dispose()
  })

  it('die erste Ausgabe zeigt das Terminal und gibt den Zug frei; Ausgabe alter Verbindungen nicht', async () => {
    const { session, store, terminal, listeners } = setup()
    await session.attach()
    listeners.data?.({ data: 'alt', connection: 3 })
    listeners.data?.({ data: 'hallo', connection: 7 })
    expect(session.attachState.value).toBe('running')
    expect(store.buildProgress).toHaveBeenCalledWith('s1', 'output', 0)
    expect(store.attachDone).toHaveBeenCalledWith('zug')
    expect(terminal.written).toEqual(['hallo'])
    session.dispose()
  })

  it('scheitert das Anhängen, steht der Grund im Terminal und die Session gilt als gescheitert', async () => {
    const { session, store, terminal } = setup({ attach: { ok: false, failure: { message: 'belegt' } } })
    await session.attach()
    expect(session.attachState.value).toBe('ended')
    expect(store.fail).toHaveBeenCalledWith('s1')
    expect(terminal.written.at(-1)).toContain('belegt')
    session.dispose()
  })

  it('endet es nach dem Bild mit Fehler, zeigt das Banner „Neu verbinden“; ein Absturz des Helfers ebenso', async () => {
    const failed = setup()
    await failed.session.attach()
    failed.listeners.exit?.({ exit: { kind: 'exited', code: 2, beforeOutput: false, killed: false }, connection: 7 })
    expect(failed.session.endedWith.value).toContain('2')
    const lost = setup()
    await lost.session.attach()
    lost.listeners.exit?.({ exit: { kind: 'host-lost' }, connection: 7 })
    expect(lost.session.connectionLost.value).toBe(true)
    expect(lost.session.endedWith.value).toBeUndefined()
  })

  it('ein sauberes Ende bleibt still; wartet der Helfer auf „Neu verbinden“, steht nur dieser Schritt am Aufbau', async () => {
    const quiet = setup()
    await quiet.session.attach()
    quiet.listeners.exit?.({ exit: { kind: 'exited', code: 0, beforeOutput: false, killed: false }, connection: 7 })
    expect(quiet.session.attachState.value).toBe('ended')
    expect(quiet.session.endedWith.value).toBeUndefined()
    expect(quiet.terminal.written).toEqual([])
    const blocked = setup()
    await blocked.session.attach()
    blocked.listeners.exit?.({ exit: { kind: 'host-lost', restartBlocked: true }, connection: 7 })
    expect(blocked.store.buildProgress).toHaveBeenCalledWith('s1', 'restart-blocked', 0)
    expect(blocked.session.connectionLost.value).toBe(false)
    expect(blocked.terminal.written).toEqual([])
  })

  it('endet es vor dem ersten Bild, steht der Grund am Schritt des Aufbaus', async () => {
    const { session, store, listeners } = setup({ shown: false })
    await session.attach()
    listeners.exit?.({ exit: { kind: 'exited', code: 2, beforeOutput: false, killed: false }, connection: 7 })
    expect(store.buildProgress).toHaveBeenCalledWith('s1', { failure: session.endedWith.value }, 0)
  })

  it('scheitert das Anhängen erst nach dem Abbau, meldet es nichts mehr', async () => {
    let answer: (value: unknown) => void = () => undefined
    const { session, store, pty, terminal } = setup()
    pty.attach.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve as (value: unknown) => void)))
    const running = session.attach()
    await vi.waitFor(() => expect(pty.attach).toHaveBeenCalled())
    session.dispose()
    answer({ ok: false, failure: { message: 'belegt' } })
    await running
    expect(store.fail).not.toHaveBeenCalled()
    expect(terminal.written).toEqual([])
  })

  it('der Abbau löst die Verbindung in fester Reihenfolge und nimmt danach nichts mehr an', async () => {
    const { session, calls, terminal, listeners } = setup()
    await session.attach()
    calls.length = 0
    session.dispose()
    expect(calls).toEqual(['close', 'detach', 'stateChanged', 'attachDone', 'buildEnded'])
    expect(session.alive()).toBe(false)
    listeners.data?.({ data: 'spät', connection: 7 })
    expect(terminal.written).toEqual([])
  })
})
