/** Die Aufzeichnung der Leistung (remote-control/361): Rangliste, Stillstände, Zeit ohne Namen, Ende und Grenzen. */
import { AsyncResource } from 'node:async_hooks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMainThreadWatch } from '@src/main/diagnostics/main-thread'

/** Eine Uhr von Hand: `block` rechnet auf dem Thread, `pass` lässt Zeit vergehen, ohne zu rechnen. */
function setup() {
  let now = 0
  let cpu = 0
  const spots = [{ name: 'rechnen index.js:1', ownMs: 7, totalMs: 9 }]
  const sampler = { start: vi.fn(), stop: vi.fn(() => spots) }
  const clock = { now: () => now, cpuMs: () => cpu, threadMs: () => cpu }
  const watch = createMainThreadWatch({ warn: vi.fn() }, clock, sampler)
  watch.start()
  const pass = (ms: number) => {
    for (let gone = 0; gone < ms; gone += 250) {
      now += 250
      vi.advanceTimersByTime(250)
    }
  }
  const block = (ms: number) => {
    now += ms
    cpu += ms
  }
  return { ...watch, pass, block, sampler, spots }
}

/** Ein Vorgang, der wartet: `finish` beendet ihn. */
function waiting<T>(watch: Pick<ReturnType<typeof setup>, 'during'>, name: string) {
  let finish: (value: T) => void = () => {}
  const done = watch.during(name, () => new Promise<T>((resolve) => (finish = resolve)))
  return async (value: T) => {
    finish(value)
    await done
  }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('Aufzeichnung der Leistung (remote-control/361)', () => {
  it('nennt je Vorgang, wer ihn auslöste, auch nach einem Warten, aber keinen beendeten', async () => {
    const { recording, during, block } = setup()
    recording.start(10)
    const read = (ms: number) => during('board.read', () => block(ms))
    let later = () => {}
    await during('pulls.list', async () => {
      await Promise.resolve()
      read(5)
      later = AsyncResource.bind(() => read(1))
    })
    during('costs.read', () => (read(20), read(10)))
    later()
    const board = recording.stop()?.operations.find(({ name }) => name === 'board.read')
    expect(board).toMatchObject({ count: 4 })
    expect(board?.callers).toEqual([
      { name: 'costs.read', count: 2, totalMs: 30 },
      { name: 'pulls.list', count: 1, totalMs: 5 }
    ])
  })

  it('nennt im Ergebnis, welche Funktionen rechneten, auch wenn sie von selbst endet', () => {
    const { recording, pass, sampler, spots } = setup()
    expect(recording.start(1)).not.toHaveProperty('hotSpots')
    expect(sampler.start).toHaveBeenCalledOnce()
    expect(recording.read()).not.toHaveProperty('hotSpots')
    pass(61_000)
    expect(recording.read()).toMatchObject({ state: 'ended', hotSpots: spots })
    recording.read()
    expect(sampler.stop).toHaveBeenCalledOnce()
  })

  it('ordnet nach Gesamtzeit und nennt Anzahl, Summe, Median, 90-%-Wert, längsten Lauf und Fehler', () => {
    const { recording, during, block } = setup()
    recording.start(10)
    for (let ms = 1; ms <= 100; ms++) during('board.read', () => block(ms))
    during('chats.save', () => (block(40), { reason: 'write-failed' }))
    expect(() =>
      during('chats.save', () => {
        throw Error('/geheim/pfad')
      })
    ).toThrow('/geheim/pfad')
    const result = recording.stop()
    expect(result?.operations.map(({ name }) => name)).toEqual(['board.read', 'chats.save'])
    expect(result?.operations[0]).toMatchObject({
      count: 100,
      totalMs: 5050,
      onThreadMs: 5050,
      longestMs: 100,
      errors: 0
    })
    const [first] = result?.operations ?? []
    expect(Math.abs((first?.medianMs ?? 0) - 50)).toBeLessThan(3)
    expect(Math.abs((first?.p90Ms ?? 0) - 90)).toBeLessThan(5)
    expect(result?.operations[1]).toMatchObject({ count: 2, totalMs: 40, errors: 2 })
  })

  it('trennt Warten von der Zeit am Stück und nennt, was noch läuft', async () => {
    const watch = setup()
    watch.recording.start(10)
    const status = waiting(watch, 'git.status')
    waiting(watch, 'git.fetch')
    watch.pass(500)
    await status('fertig')
    watch.pass(500)
    expect(watch.recording.read()).toMatchObject({
      state: 'recording',
      operations: [{ name: 'git.status', totalMs: 500, onThreadMs: 0 }],
      running: [{ name: 'git.fetch', ms: 1000 }]
    })
  })

  it('weist Rechenzeit ohne Namen aus und zählt ineinander laufende Vorgänge dabei einmal', () => {
    const { recording, during, block } = setup()
    recording.start(10)
    during('sessions.list', () => during('git.head', () => block(30)))
    block(70)
    expect(recording.stop()).toMatchObject({ threadCpuMs: 100, namedMs: 30, unnamedMs: 70 })
  })

  it('nennt Stillstände mit Dauer und Vorgängen, auch solche unter einer Sekunde', () => {
    const { recording, during, block, pass } = setup()
    recording.start(10)
    pass(1_000)
    during('chats.load', () => block(400))
    pass(250)
    block(200)
    pass(250)
    expect(recording.stop()?.stalls).toEqual({
      count: 2,
      totalMs: 600,
      longest: [
        { ms: 400, during: ['chats.load'] },
        { ms: 200, during: [] }
      ]
    })
  })

  it('endet nach der gewählten Zeit von selbst; danach zählt nichts mehr, und das Ergebnis bleibt', () => {
    const { recording, during, block, pass } = setup()
    recording.start(1)
    during('board.read', () => block(10))
    pass(61_000)
    during('board.read', () => block(10))
    expect(recording.stop()).toBeUndefined()
    expect(recording.read()).toMatchObject({ state: 'ended', elapsedMs: 60_000, operations: [{ count: 1 }] })
  })

  it('beginnt keine zweite neben der laufenden und zählt nichts, was vorher begann', async () => {
    const watch = setup()
    const early = waiting(watch, 'board.read')
    expect(watch.recording.read()).toBeUndefined()
    watch.pass(250)
    expect(watch.recording.start(1)).toMatchObject({ state: 'recording', operations: [] })
    expect(watch.recording.start(1)).toBeUndefined()
    await early('fertig')
    expect(watch.recording.stop()?.operations).toEqual([])
  })

  it('hält höchstens 200 Namen, zählt den Rest und nennt die 50 teuersten', () => {
    const { recording, during, block } = setup()
    recording.start(10)
    for (let at = 0; at < 230; at++) during(`vorgang.${at}`, () => block(1))
    const result = recording.stop()
    expect(result).toMatchObject({ dropped: 30, more: 150 })
    expect(result?.operations).toHaveLength(50)
  })

  it('benennt alle Methoden eines Teils nach Bereich und Methode', async () => {
    const { recording, namedAll } = setup()
    recording.start(10)
    const git = namedAll({ limit: 3, status: async (folder: string) => ({ reason: 'timeout', folder }) }, 'git')
    await git.status('/geheim/projekt')
    const result = recording.stop()
    expect(git.limit).toBe(3)
    expect(result?.operations).toMatchObject([{ name: 'git.status', errors: 1 }])
    expect(JSON.stringify(result)).not.toContain('geheim')
  })
})
