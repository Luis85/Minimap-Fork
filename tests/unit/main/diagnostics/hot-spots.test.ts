/** Die Stichproben einer Aufzeichnung (remote-control/350): welche Funktionen rechneten, ohne Ordner zu verraten. */
import type { Profiler } from 'node:inspector'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { spotsIn, v8Sampler } from '@src/main/diagnostics/hot-spots'

const HOME = join(import.meta.dirname, 'jemand')
const IN_HOME = pathToFileURL(join(HOME, 'out/main/index.js')).href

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
      node(3, 'liste', [4, 5], IN_HOME),
      node(4, 'lesen', [], join(HOME, 'index.js')),
      node(5, '(garbage collector)')
    ]
    const profile = { nodes, startTime: 0, endTime: 0, samples: [2, 3, 4, 4, 5], timeDeltas: [9e6, 1e4, 1e4, 2e4, 5e3] }
    expect(spotsIn(profile, HOME)).toEqual([
      { name: 'liste index.js:10', ownMs: 10, totalMs: 45 },
      { name: 'lesen index.js:10', ownMs: 30, totalMs: 30 },
      { name: '(garbage collector)', ownMs: 5, totalMs: 5 }
    ])
  })

  it.each([
    ['RegExp: ^/home/jemand/geheim(?:/|$)', '', '(RegExp)'],
    ['RegExp: ^geheim$', IN_HOME, '(RegExp) index.js:10'],
    ['/home/jemand/geheim', '', '(anderer Name)'],
    ['C:\\Users\\jemand', '', '(anderer Name)'],
    ['jemand@example.org', '', '(anderer Name)'],
    ['get #stand', 'node:internal/fs/utils', 'get #stand node:internal/fs/utils:10'],
    ['Bestand.lesen', 'data:text/javascript;base64,AAA/geheim.js', 'Bestand.lesen'],
    ['lesen', 'file:///home/jemand/mein%20Projekt', 'lesen'],
    ['', join(HOME, 'index.js'), '(anonym) index.js:10'],
    // Code aus Text nennt mit `sourceURL` einen Ort nach Belieben.
    ['lesen', '/home/jemand/geheim.js', 'lesen'],
    ['lesen', 'file:///home/jemand/geheim.js', 'lesen'],
    ['lesen', 'C:\\Users\\jemand\\geheim.js', 'lesen'],
    ['lesen', 'node:geheim/../a.js', 'lesen']
  ])('nennt zu „%s“ in „%s“ nur „%s“', (functionName, url, name) => {
    const nodes = [node(1, '(root)', [2]), node(2, functionName, [], url)]
    const spots = spotsIn({ nodes, startTime: 0, endTime: 0, samples: [2], timeDeltas: [1e4] }, HOME)
    expect(spots).toEqual([{ name, ownMs: 10, totalMs: 10 }])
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

  it('verrät am eigenen Prozess nicht, wonach ein regulärer Ausdruck sucht', () => {
    const path = '/home/jemand/geheim'
    const slow = new RegExp(`^(?:${path}|a|aa)+$`)
    const sampler = v8Sampler()
    sampler.start()
    const end = performance.now() + 300
    while (performance.now() < end) slow.test('a'.repeat(22) + '!')
    const names = sampler.stop().map(({ name }) => name)
    expect(names.some((name) => name.startsWith('(RegExp)'))).toBe(true)
    expect(names.join(' ')).not.toContain('jemand')
  })

  it('misst am eigenen Prozess und lässt sich ohne Beginn beenden', () => {
    const sampler = v8Sampler(process.cwd())
    expect(sampler.stop()).toEqual([])
    sampler.start()
    const end = performance.now() + 300
    let sum = 0
    while (performance.now() < end) sum += Math.sqrt(sum + 1)
    const spots = sampler.stop()
    // Der eigene Code liegt im Ordner des Programms und nennt seine Datei.
    expect(spots.some(({ name }) => name.includes('hot-spots.test.ts'))).toBe(true)
    expect(Math.max(...spots.map(({ totalMs }) => totalMs))).toBeGreaterThan(100)
    expect(sampler.stop()).toEqual([])
  })
})
