/** Die Laufzeiten in den Daten der Erweiterung (checks/07): je Ordner, begrenzt, und nie über Unlesbares hinweg. */
import { expect, it } from 'vitest'
import { createMeasurements } from '@src/main/checks'
import type { Measurement } from '@src/shared/checks/measurements'

const one = (run: string, startedAt = 1): Measurement => ({
  ...{ run, check: 'lint', startedAt, durationMs: 5, waitedMs: 0, state: 'passed' }
})
function world(kept?: number) {
  const store = { data: {} as Readonly<Record<string, unknown>>, broken: false }
  const measurements = createMeasurements(
    () => ({
      loadData: async () => (store.broken ? { reason: 'unreadable' } : { data: store.data }),
      async saveData(data) {
        store.data = JSON.parse(JSON.stringify(data)) as typeof store.data
        return { saved: true }
      }
    }),
    kept
  )
  return { store, measurements }
}

it('merkt je Ordner, auch wenn Läufe zugleich enden, und jeden Lauf nur einmal', async () => {
  const { store, measurements } = world()
  await Promise.all([
    measurements.add('/a', one('eins')),
    measurements.add('/a', one('zwei')),
    measurements.add('/a', one('eins')),
    measurements.add('/b', one('drei')),
    measurements.begun('/a', { run: 'eins', commit: 'abc' })
  ])
  const read = await measurements.read('/a')
  expect(read?.runs.map(({ run, commit }) => [run, commit])).toEqual([
    ['eins', 'abc'],
    ['zwei', undefined]
  ])
  expect(Object.keys(store.data).toSorted()).toEqual(['/a', '/b'])
})

it('behält über alle Ordner nur die jüngsten', async () => {
  const { measurements } = world(2)
  for (const at of [1, 2, 3]) await measurements.add(at === 2 ? '/b' : '/a', one('l' + at, at))
  expect((await measurements.read('/a'))?.runs.map(({ run }) => run)).toEqual(['l3'])
  expect((await measurements.read('/b'))?.runs.map(({ run }) => run)).toEqual(['l2'])
})

it('ersetzt Unlesbares nicht und nimmt keinen Eintrag eines anderen Ordners', async () => {
  const { store, measurements } = world()
  await measurements.add('/a', one('eins'))
  store.broken = true
  expect(await measurements.add('/a', one('zwei'))).toBe(false)
  expect(await measurements.read('/a')).toBeUndefined()
  store.broken = false
  store.data = { '/neu': store.data['/a'] }
  expect((await measurements.read('/neu'))?.runs).toEqual([])
})

it('ein eingetragenes Ergebnis bleibt; nur wer noch keines hatte, bekommt eines', async () => {
  const { measurements } = world()
  await measurements.add('/a', { ...one('eins'), state: 'failed' })
  await measurements.add('/a', one('eins'))
  await measurements.add('/a', { ...one('zwei'), state: 'broken' })
  await measurements.add('/a', one('zwei'))
  const states = (await measurements.read('/a'))?.runs.map(({ run, state }) => [run, state])
  expect(states).toEqual([
    ['eins', 'failed'],
    ['zwei', 'passed']
  ])
})
