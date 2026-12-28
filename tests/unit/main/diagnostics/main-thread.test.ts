/** Der Wächter des Hauptthreads (remote-control/313): Bleibt er über eine Sekunde blockiert, steht das im Protokoll. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMainThreadWatch } from '@src/main/diagnostics/main-thread'

type Line = { operation: string; details: Record<string, unknown> }

/** Eine Uhr von Hand: `block` hält den Thread an, `pass` lässt die Zeit ohne Blockade vergehen. */
function setup() {
  let now = 0
  let cpu = 0
  const lines: Line[] = []
  const log = { warn: (operation: string, details: Record<string, unknown>) => void lines.push({ operation, details }) }
  const watch = createMainThreadWatch(log, { now: () => now, cpuMs: () => cpu, threadMs: () => cpu })
  const pass = (ms: number) => {
    for (let gone = 0; gone < ms; gone += 250) {
      now += 250
      vi.advanceTimersByTime(250)
    }
  }
  const block = (ms: number, busy = ms) => {
    now += ms
    cpu += busy
  }
  return { watch, lines, pass, block }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('Wächter des Hauptthreads (remote-control/313)', () => {
  it('schweigt, solange der Thread rechtzeitig wieder da ist', () => {
    const { watch, lines, pass, block } = setup()
    const running = watch.start()
    pass(5_000)
    watch.during('board.read', () => block(700))
    pass(5_000)
    expect(lines).toEqual([])
    running.dispose()
  })

  it('nennt Dauer, Rechenzeit und den Vorgang, der den Thread hielt', () => {
    const { watch, lines, pass, block } = setup()
    watch.start()
    pass(1_000)
    watch.during('sessions.list', () => 1)
    watch.during('chats.save', () => block(1_400, 1_300))
    pass(250)
    expect(lines).toEqual([
      {
        operation: 'main-thread.blocked',
        details: { ms: 1_650, cpuMs: 1_300, during: ['chats.save', 'sessions.list'] }
      }
    ])
  })

  it('nennt auch einen Vorgang, der nach einem Warten weiterrechnet, und keinen, der längst fertig ist', async () => {
    const { watch, lines, pass, block } = setup()
    watch.start()
    await watch.during('git.status', () => Promise.resolve())
    pass(500)
    let done = () => {}
    const reading = watch.during('board.read', () => new Promise<void>((resolve) => (done = resolve)))
    pass(500)
    block(2_000)
    pass(250)
    expect(lines.map(({ details }) => details['during'])).toEqual([['board.read']])
    done()
    await reading
    pass(250)
    block(2_000)
    pass(250)
    expect(lines.at(-1)?.details['during']).toEqual([])
  })

  it('hält einen Rechner, der schlief, nicht für blockiert', () => {
    const { watch, lines, pass, block } = setup()
    watch.start()
    pass(500)
    block(3_600_000, 5)
    pass(500)
    expect(lines).toEqual([])
  })

  it('schreibt höchstens zehn Zeilen je Minute und sagt danach, wie viele fehlen', () => {
    const { watch, lines, pass, block } = setup()
    watch.start()
    for (let time = 0; time < 14; time++) {
      block(1_500)
      pass(250)
    }
    expect(lines).toHaveLength(10)
    pass(60_000)
    block(1_500)
    pass(250)
    expect(lines.at(-1)?.details).toMatchObject({ skipped: 4 })
  })

  it('gibt Ergebnis, Fehler und Ablehnung unverändert weiter und zählt danach nicht mehr mit', async () => {
    const { watch, lines, pass, block } = setup()
    watch.start()
    expect(watch.during('a', () => 3)).toBe(3)
    expect(() =>
      watch.during('b', () => {
        throw Error('b')
      })
    ).toThrow('b')
    await expect(watch.during('c', () => Promise.reject(Error('c')))).rejects.toThrow('c')
    pass(500)
    block(1_500)
    pass(250)
    expect(lines.at(-1)?.details['during']).toEqual([])
  })

  it('benennt Methoden eines Teils, ohne es sonst zu ändern', () => {
    const { watch, lines, pass, block } = setup()
    watch.start()
    const part = { limit: 3, save: (ms: number) => (block(ms), ms), load: () => 'x' }
    const named = watch.named(part, { save: 'chats.save' })
    expect([named.limit, named.load(), named.save(1_500)]).toEqual([3, 'x', 1_500])
    pass(250)
    expect(lines.at(-1)?.details['during']).toEqual(['chats.save'])
  })

  it('endet mit dispose', () => {
    const { watch, lines, block } = setup()
    watch.start().dispose()
    block(5_000)
    vi.advanceTimersByTime(5_000)
    expect(lines).toEqual([])
    expect(vi.getTimerCount()).toBe(0)
  })
})
