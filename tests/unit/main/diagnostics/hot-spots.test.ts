/** Die Stichproben einer Aufzeichnung (remote-control/350): welche Funktionen rechneten, ohne Ordner zu verraten. */
import type { Profiler } from 'node:inspector'
import { describe, expect, it } from 'vitest'
import { spotsIn, v8Sampler } from '@src/main/diagnostics/hot-spots'

const node = (id: number, functionName: string, children: number[] = [], url = ''): Profiler.ProfileNode => ({
  id,
  callFrame: { functionName, scriptId: '0', url, lineNumber: 9, columnNumber: 0 },
  children
})

describe('Stichproben der Rechenzeit', () => {
  it('nennt je Funktion eigene Zeit und Summe, ohne Ruhe und ohne Ordner', () => {
    const nodes = [
      node(1, '(root)', [2, 3]),
      node(2, '(idle)'),
      node(3, 'liste', [4, 5], 'file:///home/jemand/geheim/index.js'),
      node(4, 'lesen', [], 'C:\\Users\\jemand\\index.js'),
      node(5, '(garbage collector)')
    ]
    const profile = { nodes, startTime: 0, endTime: 0, samples: [2, 3, 4, 4, 5], timeDeltas: [9e6, 1e4, 1e4, 2e4, 5e3] }
    expect(spotsIn(profile)).toEqual([
      { name: 'liste index.js:10', ownMs: 10, totalMs: 45 },
      { name: 'lesen index.js:10', ownMs: 30, totalMs: 30 },
      { name: '(garbage collector)', ownMs: 5, totalMs: 5 }
    ])
  })

  it('zählt eine Funktion, die sich selbst aufruft, in der Summe einmal', () => {
    const nodes = [node(1, '(root)', [2]), node(2, 'baum', [3]), node(3, 'baum')]
    expect(spotsIn({ nodes, startTime: 0, endTime: 0, samples: [3], timeDeltas: [1e4] })).toEqual([
      { name: 'baum', ownMs: 10, totalMs: 10 }
    ])
  })

  it('zählt nicht, was das Messen selbst kostet', () => {
    const nodes = [
      node(1, '(root)', [2]),
      node(2, 'start', [3]),
      node(3, 'post', [4], 'node:inspector'),
      node(4, 'dispatch')
    ]
    expect(spotsIn({ nodes, startTime: 0, endTime: 0, samples: [4], timeDeltas: [1e6] })).toEqual([])
  })

  it('misst am eigenen Prozess und lässt sich ohne Beginn beenden', () => {
    const sampler = v8Sampler()
    expect(sampler.stop()).toEqual([])
    sampler.start()
    const end = performance.now() + 300
    let sum = 0
    while (performance.now() < end) sum += Math.sqrt(sum + 1)
    const spots = sampler.stop()
    expect(Math.max(...spots.map(({ totalMs }) => totalMs))).toBeGreaterThan(100)
    expect(sampler.stop()).toEqual([])
  })
})
