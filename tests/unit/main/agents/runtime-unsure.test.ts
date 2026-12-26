/**
 * Wem die Adresse des Agenten gehört, ist während eines Commits nicht zu sagen (`.git/index.lock`). Das ist kein Profil
 * des Projekts: Die Laufzeit fragt von selbst bald erneut (AGENT-N2).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

type Bench = ReturnType<typeof agentBench>
const settle = () => vi.advanceTimersByTimeAsync(0)
const MINUTE = 60_000
const work = async (bench: Bench) => (await bench.overview())?.work?.map(({ message, state }) => [message, state])

async function opened(): Promise<{ bench: Bench; window: { dispose(): void } }> {
  const bench = agentBench()
  bench.state.hidesAnswered = true
  const window = bench.runtime.environmentOpened(ROOT)
  await settle()
  return { bench, window }
}

describe('Adresse gerade nicht feststellbar', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('liest eine Nachricht nach, sobald es wieder geht, ohne eine neue', async () => {
    const { bench } = await opened()
    bench.state.unsure = true
    bench.write('m1')
    await vi.advanceTimersByTimeAsync(5 * MINUTE)
    expect(bench.turns).toEqual([])
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.turns).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stellt eine fertige Antwort nach, einmal, und nennt die Nachricht bis dahin wartend', async () => {
    const { bench } = await opened()
    bench.write('m1')
    await settle()
    bench.state.unsure = true
    expect(await work(bench)).toEqual([['m1', 'running']])
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    expect(bench.replies).toEqual([])
    expect(await work(bench)).toEqual([['m1', 'queued']])
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.replies.map(({ text }) => text)).toEqual(['Eins'])
    expect(await work(bench)).toBeUndefined()
    expect(bench.turns).toHaveLength(1)
  })

  it('zeigt einen laufenden Gedanken weiter und stoppt ihn', async () => {
    const { bench } = await opened()
    bench.write('m1')
    await settle()
    bench.state.unsure = true
    expect(await bench.overview()).toMatchObject({ status: 'thinking' })
    expect(bench.runtime.stop(ROOT, { agent: 'assistant', chat: 'c1', message: 'm1' })).toBe(true)
    await settle()
    expect(bench.turns[0]!.signal.aborted).toBe(true)
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    expect(await work(bench)).toEqual([['m1', 'canceled']])
  })

  it('zeigt einen laufenden Gedanken auch nach dem Schließen und Öffnen des Ordners und stoppt ihn (G1)', async () => {
    const { bench, window } = await opened()
    bench.write('m1')
    await settle()
    window.dispose()
    bench.state.unsure = true
    bench.runtime.environmentOpened(ROOT)
    await vi.advanceTimersByTimeAsync(5 * MINUTE)
    expect(await work(bench)).toEqual([['m1', 'running']])
    expect((await bench.overview())!.work![0]).not.toHaveProperty('halted')
    expect(bench.runtime.stop(ROOT, { agent: 'assistant', chat: 'c1', message: 'm1' })).toBe(true)
    await settle()
    expect(bench.turns[0]!.signal.aborted).toBe(true)
    expect(await work(bench)).toEqual([['m1', 'canceled']])
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    expect(bench.turns).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('findet seine Chats, wenn die Umgebung genau dann öffnet', async () => {
    const bench = agentBench()
    bench.state.unsure = true
    bench.write('m1')
    bench.runtime.environmentOpened(ROOT)
    await settle()
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.turns).toHaveLength(1)
  })

  it('fragt auch erneut, wenn erst die Chats nicht lesbar waren', async () => {
    const { bench } = await opened()
    bench.state.unreadable = true
    bench.write('m1')
    await settle()
    expect(bench.turns).toEqual([])
    bench.state.unreadable = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.turns).toHaveLength(1)
  })

  it('nennt nach dem Senden den Grund, sobald die Sperre länger dauert, und danach nicht mehr (M2-24)', async () => {
    const { bench } = await opened()
    bench.state.unsure = true
    bench.write('m1')
    await settle()
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    expect(await bench.overview()).not.toHaveProperty('halted')
    bench.changed.mockClear()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(bench.changed).toHaveBeenCalled()
    expect(await bench.overview()).toMatchObject({ status: 'halted', halted: 'delivery-waiting' })
    // Nach einer Weile fragt er seltener; wer hinsieht, bringt den nächsten Versuch gleich.
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE)
    bench.state.unsure = false
    expect(await bench.overview()).toMatchObject({ halted: 'delivery-waiting' })
    await vi.advanceTimersByTimeAsync(1_000)
    expect(bench.turns).toHaveLength(1)
    expect(await bench.overview()).toMatchObject({ status: 'thinking' })
    expect(await bench.overview()).not.toHaveProperty('halted')
  })

  it('stellt eine Antwort auch nach einem Tag Sperre von selbst zu und nennt bis dahin den Grund (M2-24)', async () => {
    const { bench } = await opened()
    bench.write('m1')
    await settle()
    bench.state.unsure = true
    bench.turns[0]!.finish(answer('Eins'))
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE)
    expect((await bench.overview())!.work).toEqual([
      { chat: 'c1', message: 'm1', state: 'queued', halted: 'delivery-waiting' }
    ])
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.replies.map(({ text }) => text)).toEqual(['Eins'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stellt auch die Antwort zu, die erst ein Profil aufhielt, das während einer langen Sperre verschwand (L2)', async () => {
    const { bench } = await opened()
    bench.write('m1')
    await settle()
    bench.state.profile = true
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    expect(vi.getTimerCount()).toBe(0)
    Object.assign(bench.state, { unsure: true, profile: false })
    bench.runtime.messageReceived(ROOT)
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE)
    expect(bench.replies).toEqual([])
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.replies.map(({ text }) => text)).toEqual(['Eins'])
    expect(await work(bench)).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('fragt nach der Sperre nicht weiter, wenn das Profil noch da ist (L2)', async () => {
    const { bench } = await opened()
    bench.write('m1')
    await settle()
    bench.state.profile = true
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    bench.state.unsure = true
    bench.runtime.messageReceived(ROOT)
    await vi.advanceTimersByTimeAsync(60 * MINUTE)
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(vi.getTimerCount()).toBe(0)
    expect(bench.replies).toEqual([])
    bench.state.profile = false
    bench.runtime.messageReceived(ROOT)
    await settle()
    expect(bench.replies.map(({ text }) => text)).toEqual(['Eins'])
  })

  it('liest eine Nachricht auch nach Stunden Sperre von selbst, ohne ein Ereignis (L3)', async () => {
    for (const block of ['unsure', 'unreadable'] as const) {
      const { bench } = await opened()
      bench.state[block] = true
      bench.write('m1')
      await vi.advanceTimersByTimeAsync(60 * MINUTE)
      expect(await bench.overview()).toMatchObject({ status: 'halted', halted: 'delivery-waiting' })
      await vi.advanceTimersByTimeAsync(120 * MINUTE)
      bench.state[block] = false
      bench.changed.mockClear()
      await vi.advanceTimersByTimeAsync(5 * MINUTE)
      expect(bench.changed).toHaveBeenCalled()
      expect(bench.turns).toHaveLength(1)
      expect(await bench.overview()).not.toHaveProperty('halted')
      expect(vi.getTimerCount()).toBe(0)
    }
  })

  it('fragt nach langer Sperre gleich wieder dicht, wenn jemand hinsieht oder etwas geschieht (L3)', async () => {
    for (const happens of ['look', 'write'] as const) {
      const { bench } = await opened()
      bench.state.unsure = true
      bench.write('m1')
      await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE)
      if (happens === 'look') await bench.overview()
      else bench.runtime.messageReceived(ROOT)
      await settle()
      bench.state.unsure = false
      await vi.advanceTimersByTimeAsync(1_000)
      expect(bench.turns, happens).toHaveLength(1)
    }
  })

  it('hört mit dem Fenster auch nach Stunden auf zu fragen (L3)', async () => {
    const { bench, window } = await opened()
    bench.state.unsure = true
    bench.write('m1')
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE)
    expect(vi.getTimerCount()).toBe(1)
    window.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('fragt nach einer Weile selten und beginnt mit der nächsten Nachricht wieder', async () => {
    const { bench } = await opened()
    bench.state.unsure = true
    bench.write('m1')
    await vi.advanceTimersByTimeAsync(60 * MINUTE)
    expect(bench.chats.rootOf.mock.calls.length).toBeLessThan(100)
    await vi.advanceTimersByTimeAsync(23 * 60 * MINUTE)
    // Ein Zeitgeber, höchstens alle fünf Minuten.
    expect(vi.getTimerCount()).toBe(1)
    expect(bench.chats.rootOf.mock.calls.length).toBeLessThan(100 + (23 * 60) / 5)
    bench.write('m2', 'Und?', 'c2')
    await settle()
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.turns).toHaveLength(2)
  })

  it('fragt für ein Profil des Projekts nicht erneut', async () => {
    const { bench } = await opened()
    bench.state.profile = true
    bench.write('m1')
    await settle()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('lässt beim Schließen des Fensters und beim Beenden keinen Zeitgeber übrig', async () => {
    for (const ends of ['window', 'app'] as const) {
      const { bench, window } = await opened()
      bench.runtime.environmentOpened(absolutePath('/projects/demo-worktree')).dispose()
      bench.state.unsure = true
      bench.write('m1')
      await settle()
      expect(vi.getTimerCount()).toBe(1)
      if (ends === 'window') window.dispose()
      else bench.runtime.dispose()
      expect(vi.getTimerCount()).toBe(0)
      await vi.advanceTimersByTimeAsync(MINUTE)
      expect(bench.turns).toEqual([])
    }
  })

  it('lässt auch keinen übrig, wenn das Fenster schließt, bevor ein Agent gefunden war', async () => {
    for (const ends of ['window', 'app'] as const) {
      const bench = agentBench()
      bench.state.unsure = true
      const window = bench.runtime.environmentOpened(ROOT)
      await settle()
      expect(vi.getTimerCount()).toBe(1)
      if (ends === 'window') window.dispose()
      else bench.runtime.dispose()
      expect(vi.getTimerCount()).toBe(0)
    }
  })

  it('nennt eine Pause nicht mehr, die der Nutzer währenddessen aufhob', async () => {
    const { bench } = await opened()
    bench.pause(true)
    await settle()
    expect(await bench.overview()).toMatchObject({ status: 'halted', halted: 'inbox-paused' })
    await settle()
    bench.state.unsure = true
    bench.changed.mockClear()
    bench.pause(false)
    await settle()
    expect(bench.changed).toHaveBeenCalled()
    expect(await bench.overview()).not.toHaveProperty('halted')
  })

  it('fragt nach dem Grund auch dann neu, wenn die Übersicht gerade noch auf den alten wartet', async () => {
    const { bench } = await opened()
    bench.pause(true)
    await settle()
    let release = (): void => undefined
    const slow = new Promise<void>((resolve) => (release = resolve))
    bench.chats.halt.mockImplementationOnce(async () => {
      await slow
      return { all: 'inbox-paused', chats: [] }
    })
    expect(await bench.overview()).toMatchObject({ halted: 'inbox-paused' })
    bench.state.unsure = true
    bench.pause(false)
    await settle()
    release()
    await settle()
    expect(await bench.overview()).not.toHaveProperty('halted')
  })
})

describe('Fenster öffnet, während der Ordner schon gesperrt ist (AGENT-35)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  const locked = { id: 'assistant', status: 'halted', halted: 'delivery-waiting' }
  async function opening() {
    const bench = agentBench()
    bench.state.unsure = true
    bench.write('m1')
    const window = bench.runtime.environmentOpened(ROOT)
    await settle()
    return { bench, window }
  }

  it('zeigt den Agenten mit dem Grund, sobald auch der zweite Versuch scheitert, und schreibt ihn einmal ins Protokoll', async () => {
    const { bench } = await opening()
    expect(await bench.overview()).toBeUndefined()
    bench.changed.mockClear()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(bench.changed).toHaveBeenCalledTimes(1)
    expect(await bench.overview()).toMatchObject(locked)
    await vi.advanceTimersByTimeAsync(60 * MINUTE)
    expect(await bench.overview()).toMatchObject(locked)
    expect(bench.log.error.mock.calls).toEqual([['agents.halted', 'delivery-waiting']])
    // Nach einer halben Stunde fragt er seltener; bis dahin weckt ihn die Zustellung, sobald sie den Stamm hat.
    bench.state.unsure = false
    bench.runtime.messageReceived(ROOT)
    await settle()
    expect(bench.turns).toHaveLength(1)
    expect(await bench.overview()).toMatchObject({ status: 'thinking' })
    expect(await bench.overview()).not.toHaveProperty('halted')
  })

  it('arbeitet auch nach Stunden von selbst weiter, ohne ein Ereignis (L3)', async () => {
    for (const looks of [false, true]) {
      const { bench } = await opening()
      await vi.advanceTimersByTimeAsync(180 * MINUTE)
      expect(await bench.overview()).toMatchObject(locked)
      bench.state.unsure = false
      // Wer hinsieht, findet die Sperre weg; dann liest er auch gleich.
      if (looks) expect(await bench.overview()).not.toHaveProperty('halted')
      await vi.advanceTimersByTimeAsync(looks ? 1_000 : 5 * MINUTE)
      expect(bench.turns).toHaveLength(1)
      expect(await bench.overview()).toMatchObject({ status: 'thinking' })
      expect(vi.getTimerCount()).toBe(0)
      bench.runtime.dispose()
    }
  })

  it('nennt bei einer kurzen Sperre und beim gewöhnlichen Öffnen nichts davon', async () => {
    const { bench } = await opening()
    await vi.advanceTimersByTimeAsync(900)
    expect(await bench.overview()).toBeUndefined()
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(100)
    expect(bench.turns).toHaveLength(1)
    expect(bench.log.error).not.toHaveBeenCalled()
  })

  it('verschwindet wieder, wenn die Adresse einem Profil des Projekts gehört, und meldet es', async () => {
    const { bench } = await opening()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(await bench.overview()).toMatchObject(locked)
    Object.assign(bench.state, { unsure: false, profile: true })
    bench.changed.mockClear()
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.changed).toHaveBeenCalledTimes(1)
    expect(await bench.overview()).toBeUndefined()
  })

  it('zeigt in zufälligen Folgen nie beides zugleich und am Ende den Agenten ohne Grund', async () => {
    let state = 1
    const next = (below: number) => (state = (state * 48_271) % 2_147_483_647) % below
    for (let run = 0; run < 60; run++) {
      const { bench, window } = await opening()
      const windows = [window]
      const steps = [
        () => void (bench.state.unsure = !bench.state.unsure),
        () => vi.advanceTimersByTimeAsync(next(5_000)),
        () => void windows.push(bench.runtime.environmentOpened(ROOT)),
        () => windows.length > 1 && windows.shift()!.dispose(),
        () => bench.runtime.messageReceived(ROOT)
      ]
      for (let step = 0; step < 12; step++) {
        await steps[next(steps.length)]!()
        expect((await bench.runtime.overview(ROOT)).length, `Lauf ${run}`).toBeLessThan(2)
      }
      bench.state.unsure = false
      await vi.advanceTimersByTimeAsync(MINUTE)
      expect(await bench.overview(), `Lauf ${run}`).not.toHaveProperty('halted')
      expect(bench.turns, `Lauf ${run}`).toHaveLength(1)
      for (const one of windows) one.dispose()
      expect(vi.getTimerCount(), `Lauf ${run}`).toBe(0)
    }
  })
})
