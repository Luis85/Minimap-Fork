// Schritte nebeneinander (infrastructure/24): Typprüfung und check:fast starten ihre Teile zugleich, melden jeden Teil, wenn er
// fertig ist, und scheitern, wenn einer scheitert.
import { describe, expect, it } from 'vitest'
import { checkFastSteps, runSteps, typecheckSteps } from '../../../scripts/lib/parallel-steps.mjs'

type Result = { code: number | null; out: string }
const later = (ms: number, result: Result) => new Promise<Result>((done) => setTimeout(() => done(result), ms))

describe('runSteps', () => {
  it('startet alle Schritte, bevor einer fertig ist, und meldet sie in der Reihenfolge ihres Endes', async () => {
    const started: string[] = []
    const log: string[] = []
    let clock = 0
    const outcome = await runSteps(
      [
        { name: 'lang', file: 'node', args: ['a'] },
        { name: 'kurz', file: 'node', args: ['b'] }
      ],
      (step) => {
        started.push(step.name)
        return step.name === 'lang' ? later(20, { code: 0, out: 'A\n' }) : later(1, { code: 0, out: '' })
      },
      { log: (text) => log.push(text), now: () => (clock += 1000) }
    )
    expect(started).toEqual(['lang', 'kurz'])
    expect(outcome).toEqual({ ok: true, failed: [] })
    expect(log.map((line) => line.split('\n')[0])).toEqual([
      expect.stringMatching(/^── kurz: bestanden \(\d+,\d s\)$/),
      expect.stringMatching(/^── lang: bestanden \(\d+,\d s\)$/)
    ])
    expect(log[1]).toContain('A')
  })

  it('scheitert, wenn ein Schritt scheitert oder nicht startet, und nennt ihn', async () => {
    const outcome = await runSteps(
      [
        { name: 'gut', file: 'node', args: [] },
        { name: 'rot', file: 'node', args: [] },
        { name: 'weg', file: 'node', args: [] }
      ],
      (step) =>
        Promise.resolve(
          step.name === 'gut' ? { code: 0, out: '' } : { code: step.name === 'rot' ? 2 : null, out: 'Fehler\n' }
        ),
      { log: () => {}, now: () => 0 }
    )
    expect(outcome).toEqual({ ok: false, failed: ['rot', 'weg'] })
  })
})

describe('typecheckSteps', () => {
  it('prüft die vier tsconfigs inkrementell mit eigenem Stand je Prüfung, vue-tsc mit 4 GiB', () => {
    const steps = typecheckSteps('node', '/r')
    expect(steps.map(({ args }) => args.slice(-1)[0])).toEqual([
      'tsconfig.node.json',
      'tests/e2e/tsconfig.e2e.json',
      'tsconfig.web.json',
      'tsconfig.scripts.json'
    ])
    expect(steps.every(({ file, args }) => file === 'node' && args.includes('--noEmit'))).toBe(true)
    expect(steps[2]?.args.slice(0, 2)).toEqual(['--max-old-space-size=4096', expect.stringContaining('vue-tsc')])
    const states = steps.map(({ args }) => args[args.indexOf('--tsBuildInfoFile') + 1])
    expect(states).toEqual([
      '.tsbuildinfo/node.tsbuildinfo',
      '.tsbuildinfo/e2e.tsbuildinfo',
      '.tsbuildinfo/web.tsbuildinfo',
      '.tsbuildinfo/scripts.tsbuildinfo'
    ])
    expect(steps.every(({ args }) => args.includes('--incremental'))).toBe(true)
  })
})

describe('checkFastSteps', () => {
  it('nimmt Typprüfung, oxlint und die betroffenen Tests der Projekte node, node-io, dom, renderer-node, ssr und clickdummy', () => {
    const steps = checkFastSteps('node', '/r', ['--changed', 'main'])
    expect(steps.map(({ name }) => name)).toEqual([
      ...typecheckSteps('node', '/r').map(({ name }) => name),
      'oxlint',
      'Vitest (betroffene Tests)'
    ])
    expect(steps.at(-1)?.args.slice(1)).toEqual([
      'run',
      '--passWithNoTests',
      '--changed',
      'main',
      '--project',
      'node',
      '--project',
      'node-io',
      '--project',
      'dom',
      '--project',
      'renderer-node',
      '--project',
      'ssr',
      '--project',
      'clickdummy'
    ])
  })
})
