import { describe, expect, it } from 'vitest'
import { createOneAtATime } from '@src/shared/util/one-at-a-time'

const settle = () => new Promise((resolve) => setImmediate(resolve))

describe('createOneAtATime', () => {
  function counted() {
    const ends: ((value: number) => void)[] = []
    let running = 0
    let most = 0
    const ask = createOneAtATime<number>()
    const run = async () => {
      most = Math.max(most, ++running)
      const value = await new Promise<number>((resolve) => ends.push(resolve))
      running--
      return value
    }
    return { ask, run, ends, most: () => most }
  }

  it('läuft je Schlüssel nie zweimal zugleich; wer wartet, teilt sich eine frische Antwort', async () => {
    const { ask, run, ends, most } = counted()
    const first = ask('/a', '', run)
    await settle()
    const later = [ask('/a', '', run), ask('/a', '', run), ask('/a', '', run)]
    await settle()
    expect(ends).toHaveLength(1)
    ends[0]!(1)
    await settle()
    expect(ends).toHaveLength(2)
    ends[1]!(2)
    expect(await Promise.all([first, ...later])).toEqual([1, 2, 2, 2])
    expect(most()).toBe(1)
  })

  it('andere Schlüssel laufen nebeneinander, andere Fragen zum selben nacheinander und getrennt', async () => {
    const { ask, run, ends } = counted()
    void ask('/a', '', run)
    void ask('/b', '', run)
    const other = ask('/a', 'removal', run)
    await settle()
    expect(ends).toHaveLength(2)
    ends[0]!(1)
    await settle()
    ends[2]!(3)
    expect(await other).toBe(3)
  })

  it('nach einem Fehler fragt der Nächste wieder', async () => {
    const ask = createOneAtATime<number>()
    await expect(ask('/a', '', () => Promise.reject(new Error('weg')))).rejects.toThrow('weg')
    expect(await ask('/a', '', async () => 4)).toBe(4)
  })
})
