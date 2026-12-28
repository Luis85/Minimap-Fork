/** Abrufe bei der Plattform für alle Aufrufer (git/14): wenige zugleich, gleiche zusammen, der Mensch zuerst. */
import { describe, expect, it, vi } from 'vitest'
import { AT_ONCE, AT_ONCE_FOR_OTHERS, createFetches } from '@src/main/pull-requests/fetches'

const ROOT = '/projekt'
const settled = () => new Promise((resolve) => setTimeout(resolve))

/** Abrufe, die stehen bleiben, bis der Test sie mit ihrem Schlüssel beendet oder ihr Signal endet. */
function world() {
  const fetches = createFetches()
  const started: string[] = []
  const running = new Map<string, { end: () => void; signal: AbortSignal }>()
  let most = 0
  const work = (key: string) => async (signal: AbortSignal) => {
    started.push(key)
    let own: { end: () => void; signal: AbortSignal } | undefined
    await new Promise<void>((end) => {
      running.set(key, (own = { end, signal }))
      signal.addEventListener('abort', () => end())
    })
    if (running.get(key) === own) running.delete(key)
    return `Antwort ${key}`
  }
  interface Asked {
    first?: boolean
    signal?: AbortSignal
    root?: string
    repository?: string
  }
  function ask(key: string, asked: Asked = {}) {
    const { first = false, signal = new AbortController().signal, root = ROOT, repository } = asked
    const answer = fetches.run(root, { key, first, signal, repository }, work(key))
    most = Math.max(most, running.size)
    return answer
  }
  return { fetches, started, running, ask, end: (key: string) => running.get(key)?.end(), most: () => most }
}

describe('wenige zugleich', () => {
  it('fünfzig Aufrufe laufen in kleinen Gruppen, und jeder bekommt seine Antwort', async () => {
    const { ask, running, most } = world()
    const keys = Array.from({ length: 50 }, (_, index) => `pr-${index}`)
    const all = Promise.all(keys.map((key) => ask(key)))
    while (running.size > 0) {
      expect(running.size).toBeLessThanOrEqual(AT_ONCE_FOR_OTHERS)
      for (const { end } of running.values()) end()
      await settled()
    }
    expect(most()).toBe(AT_ONCE_FOR_OTHERS)
    expect(await all).toEqual(keys.map((key) => `Antwort ${key}`))
  })

  it('jede Umgebung hat ihre eigene Grenze, und ein Fehler gibt den Platz frei', async () => {
    const { fetches, ask, started } = world()
    const signal = new AbortController().signal
    for (let index = 0; index < 5; index++)
      expect(
        await fetches.run(ROOT, { key: `rot-${index}`, first: false, signal }, () => Promise.reject(new Error('rot')))
      ).toBeUndefined()
    for (const key of ['a', 'b', 'c', 'd']) void ask(key)
    void ask('dort', { root: '/anderes' })
    expect(started).toEqual(['a', 'b', 'c', 'dort'])
  })
})

describe('das Fenster', () => {
  it('beginnt sofort, auch wenn Agenten Schlange stehen, und kommt danach vor ihnen', async () => {
    const { ask, started, end } = world()
    for (const key of ['a', 'b', 'c', 'd', 'e']) void ask(key)
    for (const key of ['f1', 'f2']) void ask(key, { first: true })
    expect(started).toEqual(['a', 'b', 'c', 'f1'])
    end('a')
    await settled()
    expect(started.at(-1)).toBe('f2')
    expect(started).toHaveLength(AT_ONCE + 1)
  })

  it('zieht einen wartenden Abruf vor, auf den schon ein Agent wartet', async () => {
    const { ask, started, end } = world()
    for (const key of ['a', 'b', 'c', 'd', 'e']) void ask(key)
    const both = [ask('e'), ask('e', { first: true })]
    expect(started).toEqual(['a', 'b', 'c', 'e'])
    end('e')
    expect(await Promise.all(both)).toEqual(['Antwort e', 'Antwort e'])
  })

  it('beginnt auch dann sofort, wenn es einen geteilten Abruf verließ und Agenten alle Plätze halten', async () => {
    const { ask, started } = world()
    for (const key of ['a', 'b', 'c', 'd', 'e']) void ask(key)
    const gone = new AbortController()
    const left = ask('a', { first: true, signal: gone.signal })
    expect(started).toEqual(['a', 'b', 'c', 'd'])
    gone.abort()
    await left
    void ask('f', { first: true })
    expect(started).toEqual(['a', 'b', 'c', 'd', 'f'])
  })

  it('auch wenn es viele geteilte verließ: Der nächste beginnt, und Agenten bekommen dadurch keinen Platz mehr', async () => {
    const { ask, started, running, end } = world()
    const queue = Array.from({ length: 12 }, (_, index) => `pr-${index}`)
    for (const key of queue) void ask(key)
    for (const key of queue.slice(4, 10)) {
      const gone = new AbortController()
      const left = ask(key, { first: true, signal: gone.signal })
      expect(started.at(-1)).toBe(key)
      gone.abort()
      await left
    }
    const both = ['f1', 'f2'].map((key) => ask(key, { first: true }))
    expect(started.at(-1)).toBe('f1')
    end('f1')
    await both[0]
    await settled()
    expect(started.at(-1)).toBe('f2')
    end('f2')
    end('pr-0')
    await settled()
    expect(running.size).toBe(8)
    expect(started).not.toContain('pr-3')
  })
})

describe('gleiche Abrufe', () => {
  it('teilen einen laufenden; danach beginnt ein neuer', async () => {
    const { ask, started, end } = world()
    const both = [ask('a'), ask('a')]
    end('a')
    expect(await Promise.all(both)).toEqual(['Antwort a', 'Antwort a'])
    void ask('a')
    expect(started).toEqual(['a', 'a'])
  })

  it('wer abbricht, nimmt keinem anderen die Antwort; ohne Wartende endet der Abruf', async () => {
    const { ask, running, end } = world()
    const gone = [new AbortController(), new AbortController(), new AbortController()]
    const [first, second] = [ask('a', { signal: gone[0]!.signal }), ask('a')]
    const { signal } = running.get('a')!
    gone[0]!.abort()
    expect(await first).toBeUndefined()
    expect(signal.aborted).toBe(false)
    end('a')
    expect(await second).toBe('Antwort a')
    const last = gone.slice(1).map((one) => ask('b', { signal: one.signal }))
    const { signal: other } = running.get('b')!
    for (const one of gone.slice(1)) one.abort()
    expect(await Promise.all(last)).toEqual([undefined, undefined])
    expect(other.aborted).toBe(true)
  })

  it('an einen abgebrochenen hängt sich niemand mehr', async () => {
    const { ask, started, end } = world()
    const gone = new AbortController()
    const first = ask('a', { signal: gone.signal })
    gone.abort()
    await first
    const second = ask('a')
    expect(started).toEqual(['a', 'a'])
    end('a')
    expect(await second).toBe('Antwort a')
  })

  it('nach einem Schreiben beginnt ein neuer; wer schon wartet, behält seinen', async () => {
    const { fetches, ask, started, end } = world()
    const before = ask('a')
    end('a')
    fetches.written(ROOT)
    const after = ask('a')
    expect(started).toEqual(['a', 'a'])
    expect(await before).toBe('Antwort a')
    end('a')
    expect(await after).toBe('Antwort a')
  })

  it('ein Schreiben gilt in jeder Umgebung am selben Repository, an einem anderen nicht', async () => {
    const { ask, fetches, started } = world()
    void ask('dort', { root: '/zweites', repository: 'Org/Demo' })
    void ask('anderes', { root: '/drittes', repository: 'org/anders' })
    void ask('ohne', { root: '/viertes' })
    fetches.written(ROOT, 'org/demo')
    void ask('dort', { root: '/zweites', repository: 'Org/Demo' })
    void ask('anderes', { root: '/drittes', repository: 'org/anders' })
    void ask('ohne', { root: '/viertes' })
    fetches.written(ROOT)
    void ask('ohne', { root: '/viertes' })
    expect(started).toEqual(['dort', 'anderes', 'ohne', 'dort'])
  })
})

it('ein wartender Aufruf endet mit seinem Signal und beginnt nie', async () => {
  const { ask, fetches, started, end } = world()
  for (const key of ['a', 'b', 'c']) void ask(key)
  const gone = new AbortController()
  const waiting = ask('d', { signal: gone.signal })
  gone.abort()
  expect(await waiting).toBeUndefined()
  end('a')
  await settled()
  expect(started).toEqual(['a', 'b', 'c'])
  const never = vi.fn(async () => 'nie')
  expect(await fetches.run(ROOT, { key: 'x', first: true, signal: gone.signal }, never)).toBeUndefined()
  expect(never).not.toHaveBeenCalled()
})
