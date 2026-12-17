import { describe, expect, it, vi } from 'vitest'
import { createShellStream, type ShellStreamServices } from '@src/renderer/src/terminal/shell-stream'
import type { ShellEntry } from '@src/renderer/src/stores/shells'
import type { PtyExit, ShellOpened } from '@src/shared/terminal'

type Chunk = { shellId: string; data: string; phase: 'replay' | 'live'; connection?: string }
type Exit = { shellId: string; exit: PtyExit; connection?: string }

/** Ein Terminal, das sich merkt, was geschrieben wurde; Schreib-Rückrufe hält es bis `flush`. */
function fakeTerminal() {
  const pending: (() => void)[] = []
  const listeners = { data: [] as ((data: string) => void)[], title: [] as ((title: string) => void)[] }
  const disposable = <T>(list: T[], item: T) => {
    list.push(item)
    return { dispose: () => void list.splice(list.indexOf(item), 1) }
  }
  return {
    cols: 100,
    rows: 30,
    written: [] as string[],
    write(data: string, done?: () => void) {
      this.written.push(data)
      if (done) pending.push(done)
    },
    onData: (listener: (data: string) => void) => disposable(listeners.data, listener),
    onResize: () => ({ dispose: () => undefined }),
    onTitleChange: (listener: (title: string) => void) => disposable(listeners.title, listener),
    type: (data: string) => listeners.data.forEach((listener) => listener(data)),
    flush: () => pending.splice(0).forEach((done) => done()),
    listeners
  }
}

function setup(entry: Partial<ShellEntry> = {}, opened: () => Promise<ShellOpened> = async () => ok) {
  const terminal = fakeTerminal()
  let current = true
  const handlers = { data: [] as ((chunk: Chunk) => void)[], exit: [] as ((exit: Exit) => void)[] }
  const services = {
    shell: {
      open: vi.fn(opened),
      write: vi.fn(),
      ack: vi.fn(),
      resize: vi.fn(),
      onData: vi.fn((_id: string, handler: (chunk: Chunk) => void) => {
        handlers.data.push(handler)
        return () => void handlers.data.splice(handlers.data.indexOf(handler), 1)
      }),
      onExit: vi.fn((_id: string, handler: (exit: Exit) => void) => {
        handlers.exit.push(handler)
        return () => void handlers.exit.splice(handlers.exit.indexOf(handler), 1)
      })
    },
    entry: () => ({ id: 's1', state: 'open', connected: false, ...entry }) as ShellEntry,
    connected: vi.fn(),
    exited: vi.fn(),
    ended: vi.fn(),
    opened: vi.fn(),
    retitled: vi.fn(),
    hidden: () => false,
    frame: (run: () => void) => run(),
    report: vi.fn()
  }
  const stream = createShellStream(
    { shellId: 's1', connection: 'c1', terminal, current: () => current, resizeIntervalMs: 0 },
    services as unknown as ShellStreamServices
  )
  const send = (chunk: Omit<Chunk, 'shellId'>) =>
    handlers.data.forEach((handler) => handler({ shellId: 's1', ...chunk }))
  const exit = (value: Omit<Exit, 'shellId'>) =>
    handlers.exit.forEach((handler) => handler({ shellId: 's1', ...value }))
  return { terminal, services, stream, send, exit, handlers, leave: () => (current = false) }
}

const ok: ShellOpened = { ok: true, shell: 'zsh', folder: '/projekt' }

describe('createShellStream (terminal/42, terminal/48)', () => {
  it('startet die Shell mit der Größe des Terminals und den Ordnern des Eintrags', async () => {
    const { services, stream } = setup({ startIn: 'src', worktree: '/wt' })
    await stream.start()
    expect(services.shell.open).toHaveBeenCalledWith({
      shellId: 's1',
      size: { cols: 100, rows: 30 },
      connection: 'c1',
      folder: 'src',
      worktree: '/wt'
    })
    expect(services.opened).toHaveBeenCalledWith('s1', ok)
  })

  it('schreibt Ausgabe ins Terminal, meldet die Verbindung und gibt Tasten weiter', async () => {
    const { terminal, services, stream, send } = setup()
    await stream.start()
    send({ data: 'hallo', phase: 'live', connection: 'c1' })
    expect(terminal.written).toEqual(['hallo'])
    expect(services.connected).toHaveBeenCalledWith('s1')
    terminal.type('ls\r')
    expect(services.shell.write).toHaveBeenCalledWith({ shellId: 's1', connection: 'c1', data: 'ls\r' })
  })

  it('wird die Seite verdeckt, bestätigt es noch nicht gezeichnete Ausgabe sofort; sichtbar wartet es', async () => {
    const { services, stream, send } = setup()
    await stream.start()
    send({ data: 'hallo', phase: 'live', connection: 'c1' })
    stream.visibilityChanged()
    expect(services.shell.ack).not.toHaveBeenCalled()
    services.hidden = () => true
    stream.visibilityChanged()
    expect(services.shell.ack).toHaveBeenCalledWith({ shellId: 's1', chars: 5, connection: 'c1' })
  })

  it('Ausgabe und Ende einer anderen Verbindung erreichen das Terminal nicht', async () => {
    const { terminal, services, stream, send, exit } = setup()
    await stream.start()
    send({ data: 'alt', phase: 'live', connection: 'c0' })
    exit({ exit: { kind: 'exited', code: 1, beforeOutput: false, killed: false } as PtyExit, connection: 'c0' })
    expect(terminal.written).toEqual([])
    expect(services.exited).not.toHaveBeenCalled()
  })

  it('nach dem Neuladen gehen Antworten auf die Wiedergabe nicht an die Shell, danach wieder', async () => {
    const { terminal, services, stream, send } = setup({ fromReload: true })
    await stream.start()
    expect(services.shell.open).toHaveBeenCalledWith(expect.objectContaining({ retained: true }))
    send({ data: 'puffer', phase: 'replay', connection: 'c1' })
    terminal.type('\x1b[1;1R')
    expect(services.shell.write).not.toHaveBeenCalled()
    terminal.flush()
    terminal.type('a')
    expect(services.shell.write).toHaveBeenCalledWith({ shellId: 's1', connection: 'c1', data: 'a' })
  })

  it('eine ausdrücklich leere Wiedergabe schreibt nichts und gibt die Antworten sofort frei', async () => {
    const { terminal, services, stream, send } = setup({ fromReload: true })
    await stream.start()
    send({ data: '', phase: 'replay', connection: 'c1' })
    expect(terminal.written).toEqual([])
    expect(services.connected).not.toHaveBeenCalled()
    terminal.type('dir\r')
    expect(services.shell.write).toHaveBeenCalledWith({ shellId: 's1', connection: 'c1', data: 'dir\r' })
  })

  it('bestätigt eine gezeichnete Wiedergabe nach dem Abbau nicht mehr', async () => {
    const { terminal, services, stream, send, leave } = setup({ fromReload: true })
    await stream.start()
    send({ data: 'x'.repeat(6_000), phase: 'replay', connection: 'c1' })
    leave()
    terminal.flush()
    expect(services.shell.ack).not.toHaveBeenCalled()
  })

  it('fehlt die gehaltene Shell, gilt sie als verloren', async () => {
    const { services, stream } = setup({ fromReload: true }, async () => ({ ok: false, reason: 'cancelled' }))
    await stream.start()
    expect(services.ended).toHaveBeenCalledWith('s1', { kind: 'lost' })
    expect(services.opened).not.toHaveBeenCalled()
  })

  it('scheitert das Öffnen, heißt sie „Start gescheitert“; nach dem Abbau ändert die Antwort nichts', async () => {
    const failing = setup({}, async () => Promise.reject(new Error('kaputt')))
    await failing.stream.start()
    expect(failing.services.report).toHaveBeenCalled()
    expect(failing.services.ended).toHaveBeenCalledWith('s1', { kind: 'start-failed' })
    const late = setup()
    const started = late.stream.start()
    late.leave()
    await started
    expect(late.services.opened).not.toHaveBeenCalled()
  })

  it('meldet das Ende an den Store und schreibt den Grund ins Terminal; der Abbau meldet alles ab', async () => {
    const { terminal, services, stream, exit, handlers } = setup()
    await stream.start()
    exit({ exit: { kind: 'exited', code: 2, beforeOutput: true, killed: false } as PtyExit, connection: 'c1' })
    expect(services.exited).toHaveBeenCalledWith(expect.objectContaining({ code: 2 }))
    expect(terminal.written.length).toBeGreaterThan(0)
    stream.dispose()
    expect(handlers.data).toEqual([])
    expect(handlers.exit).toEqual([])
    expect(terminal.listeners.data).toEqual([])
  })

  it('übernimmt den Titel einmal je Bild', async () => {
    const { terminal, services, stream } = setup()
    await stream.start()
    terminal.listeners.title.forEach((listener) => listener('vim'))
    expect(services.retitled).toHaveBeenCalledWith('vim')
  })
})
