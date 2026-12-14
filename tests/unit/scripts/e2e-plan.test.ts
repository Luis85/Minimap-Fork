// Aufteilung der E2E-Suite für `npm run test:e2e:parallel`.
import { describe, expect, it } from 'vitest'
import { KERN, e2eFiles, e2eJobs, e2eParts, failedTests } from '../../../scripts/lib/e2e-plan.mjs'

const GB = 1024 ** 3

describe('e2eJobs', () => {
  it('nimmt eine verlangte Zahl', () => {
    expect(e2eJobs('3', { cores: 2, freeBytes: GB })).toBe(3)
  })

  it('richtet sich sonst nach Kernen und freiem Speicher, mit Reserve und höchstens vier', () => {
    expect(e2eJobs(undefined, { cores: 22, freeBytes: 32 * GB })).toBe(4)
    expect(e2eJobs(undefined, { cores: 8, freeBytes: 32 * GB })).toBe(3)
    expect(e2eJobs(undefined, { cores: 22, freeBytes: 6 * GB })).toBe(1)
  })

  it('läuft ohne Ungültiges mindestens in einem Teil', () => {
    expect(e2eJobs('0', { cores: 1, freeBytes: 0 })).toBe(1)
    expect(e2eJobs('zwei', { cores: 1, freeBytes: 0 })).toBe(1)
  })
})

describe('e2eParts', () => {
  it('teilt die erste Stufe und fährt die übrigen daneben in einem Lauf', () => {
    expect(e2eParts(2)).toEqual([
      { label: 'fake 1/2', args: ['--stage=fake', '--shard=1/2'] },
      { label: 'fake 2/2', args: ['--stage=fake', '--shard=2/2'] },
      { label: 'übrige', args: ['--skip-stage=fake'] }
    ])
  })
})

describe('e2eFiles', () => {
  const matches = (filters: string[] | undefined, path: string) => filters?.some((f) => new RegExp(f).test(path))

  it('läuft ohne Auswahl über alle Dateien', () => {
    expect(e2eFiles(['--stage=fake'])).toBeUndefined()
  })

  it('wählt Dateien über den Anfang ihres Namens, mit beiden Pfadtrennern', () => {
    const filters = e2eFiles(['--files=07,22b'])
    expect(matches(filters, 'C:\\repo\\tests\\e2e\\fake\\07-terminal-anhaengen.e2e.mjs')).toBe(true)
    expect(matches(filters, '/repo/tests/e2e/fake/22b-session-baum-menue.e2e.mjs')).toBe(true)
    expect(matches(filters, '/repo/tests/e2e/fake/22-session-baum.e2e.mjs')).toBe(false)
    expect(matches(filters, '/repo/tests/e2e/fake/17-subagents.e2e.mjs')).toBe(false)
  })

  it('nimmt mit --kern die Hauptwege', () => {
    expect(e2eFiles(['--kern'])).toHaveLength(KERN.length)
    expect(matches(e2eFiles(['--kern']), '/r/fake/04-workflow-board.e2e.mjs')).toBe(true)
    expect(matches(e2eFiles(['--kern']), '/r/fake/04b-workflow-board-features.e2e.mjs')).toBe(false)
  })
})

describe('failedTests', () => {
  it('nennt nur die gescheiterten Fälle, auch aus verschachtelten Gruppen', () => {
    const report = {
      suites: [
        {
          file: 'fake/05b.e2e.mjs',
          specs: [{ title: 'grün', ok: true }],
          suites: [
            {
              file: 'fake/05b.e2e.mjs',
              specs: [{ title: 'lässt die Suche im Fokus', ok: false, file: 'fake/05b.e2e.mjs' }]
            }
          ]
        }
      ]
    }
    expect(failedTests(report)).toEqual([{ file: 'fake/05b.e2e.mjs', title: 'lässt die Suche im Fokus' }])
  })

  it('liefert ohne Bericht nichts', () => {
    expect(failedTests({})).toEqual([])
    expect(failedTests(undefined)).toEqual([])
  })
})
