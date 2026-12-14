// Auswertung der E2E-Zeiten (`scripts/measure/e2e-timings.mjs`) an einem kleinen Bericht.
import { describe, expect, it } from 'vitest'
import { fileTimings, slowestTests, testsOf } from '../../../scripts/lib/e2e-timings.mjs'

const report = {
  suites: [
    {
      title: 'a.e2e.mjs',
      file: 'a.e2e.mjs',
      specs: [{ title: 'eins', file: 'a.e2e.mjs', tests: [{ results: [{ duration: 1000 }, { duration: 500 }] }] }],
      suites: [
        {
          title: 'Gruppe',
          file: 'a.e2e.mjs',
          specs: [{ title: 'zwei', file: 'a.e2e.mjs', tests: [{ results: [{ duration: 200 }] }] }]
        }
      ]
    },
    {
      title: 'b.e2e.mjs',
      file: 'b.e2e.mjs',
      specs: [{ title: 'drei', file: 'b.e2e.mjs', tests: [{ results: [{ duration: 4000 }] }] }]
    }
  ]
}

describe('E2E-Zeiten', () => {
  it('zählt alle Versuche eines Falls und nennt die Gruppe im Titel', () => {
    expect(testsOf(report)).toEqual([
      { file: 'a.e2e.mjs', title: 'eins', ms: 1500 },
      { file: 'a.e2e.mjs', title: 'Gruppe › zwei', ms: 200 },
      { file: 'b.e2e.mjs', title: 'drei', ms: 4000 }
    ])
  })

  it('summiert je Datei, die langsamste zuerst', () => {
    expect(fileTimings(report)).toEqual([
      { file: 'b.e2e.mjs', ms: 4000, tests: 1 },
      { file: 'a.e2e.mjs', ms: 1700, tests: 2 }
    ])
  })

  it('nennt die langsamsten Fälle', () => {
    expect(slowestTests(report, 1)).toEqual([{ file: 'b.e2e.mjs', title: 'drei', ms: 4000 }])
  })

  it('ein leerer Bericht hat keine Fälle', () => {
    expect(fileTimings({})).toEqual([])
  })
})
