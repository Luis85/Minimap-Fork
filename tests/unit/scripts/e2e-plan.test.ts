// Aufteilung der E2E-Suite für `npm run test:e2e:parallel`.
import { describe, expect, it } from 'vitest'
import {
  KERN,
  e2eChunks,
  e2eFiles,
  e2eJobs,
  e2eParts,
  failedTests,
  fileFilters,
  reportName
} from '../../../scripts/lib/e2e-plan.mjs'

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
      { label: 'fake 1/2', args: ['--stage=fake', '--shard=1/2'], report: 'fake-1-result.json' },
      { label: 'fake 2/2', args: ['--stage=fake', '--shard=2/2'], report: 'fake-2-result.json' },
      { label: 'übrige', args: ['--skip-stage=fake'] }
    ])
  })

  it('gibt mit Teilen nach Zeit jedem Teil seine Dateien und seine Nummer', () => {
    const chunks = [{ files: ['01-a.e2e.mjs', '02-b.e2e.mjs'] }, { files: ['03-c.e2e.mjs'] }]
    expect(e2eParts(4, chunks)).toEqual([
      {
        label: 'fake 1/2',
        args: ['--stage=fake', '--part=1', '--files=01-a.e2e.mjs,02-b.e2e.mjs'],
        report: 'fake-1-result.json'
      },
      { label: 'fake 2/2', args: ['--stage=fake', '--part=2', '--files=03-c.e2e.mjs'], report: 'fake-2-result.json' },
      { label: 'übrige', args: ['--skip-stage=fake'] }
    ])
  })
})

describe('reportName', () => {
  it('nennt den Bericht nach Stufe und, falls geteilt, nach Teil', () => {
    expect(reportName('fake', undefined)).toBe('fake-result.json')
    expect(reportName('real', undefined)).toBe('real-result.json')
    expect(reportName('fake', '3')).toBe('fake-3-result.json')
  })
})

describe('e2eChunks', () => {
  const sizes = (chunks: { files: string[] }[] | undefined) => chunks?.map(({ files }) => files.length)

  it('teilt zusammenhängend in alphabetischer Folge, der längste Teil so kurz wie möglich', () => {
    const timings = { 'a.e2e.mjs': 10, 'b.e2e.mjs': 10, 'c.e2e.mjs': 30, 'd.e2e.mjs': 5, 'e.e2e.mjs': 5 }
    const chunks = e2eChunks(['e.e2e.mjs', 'c.e2e.mjs', 'a.e2e.mjs', 'd.e2e.mjs', 'b.e2e.mjs'], timings, 3)
    expect(chunks).toEqual([
      { files: ['a.e2e.mjs', 'b.e2e.mjs'], seconds: 20 },
      { files: ['c.e2e.mjs'], seconds: 30 },
      { files: ['d.e2e.mjs', 'e.e2e.mjs'], seconds: 10 }
    ])
  })

  it('ordnet wie Playwright: 04- vor 04b, 22- vor 22b', () => {
    const specs = ['22b-x.e2e.mjs', '04b-y.e2e.mjs', '22-x.e2e.mjs', '04-y.e2e.mjs']
    const timings = Object.fromEntries(specs.map((name) => [name, 1]))
    expect(e2eChunks(specs, timings, 1)?.[0]?.files).toEqual([
      '04-y.e2e.mjs',
      '04b-y.e2e.mjs',
      '22-x.e2e.mjs',
      '22b-x.e2e.mjs'
    ])
  })

  it('lässt bei mehr Teilen als Dateien keinen Teil leer', () => {
    const timings = { 'a.e2e.mjs': 3, 'b.e2e.mjs': 4 }
    expect(sizes(e2eChunks(['a.e2e.mjs', 'b.e2e.mjs'], timings, 4))).toEqual([1, 1])
  })

  it('nimmt mindestens einen Teil', () => {
    expect(sizes(e2eChunks(['a.e2e.mjs', 'b.e2e.mjs'], { 'a.e2e.mjs': 1 }, 0))).toEqual([2])
  })

  it('zählt Dateien ohne Messung mit dem Median der gemessenen', () => {
    const timings = { 'a.e2e.mjs': 10, 'b.e2e.mjs': 20, 'c.e2e.mjs': 90 }
    const chunks = e2eChunks(['a.e2e.mjs', 'b.e2e.mjs', 'c.e2e.mjs', 'neu.e2e.mjs'], timings, 2)
    expect(chunks).toEqual([
      { files: ['a.e2e.mjs', 'b.e2e.mjs'], seconds: 30 },
      { files: ['c.e2e.mjs', 'neu.e2e.mjs'], seconds: 110 }
    ])
  })

  it('gibt ohne Messung oder ohne Dateien nichts, dann gilt die Teilung nach Fällen', () => {
    expect(e2eChunks(['a.e2e.mjs'], {}, 2)).toBeUndefined()
    expect(e2eChunks([], { 'a.e2e.mjs': 1 }, 2)).toBeUndefined()
  })

  it('gleicht viele Dateien besser aus als gleich viele Dateien je Teil', () => {
    const specs = Array.from({ length: 12 }, (_, index) => `${String(index).padStart(2, '0')}.e2e.mjs`)
    const timings = Object.fromEntries(specs.map((name, index) => [name, index < 3 ? 40 : 5]))
    const chunks = e2eChunks(specs, timings, 3) ?? []
    expect(Math.max(...chunks.map(({ seconds }) => seconds))).toBe(80)
    expect(chunks.flatMap(({ files }) => files)).toEqual(specs)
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

  it('wählt mit ganzem Namen genau diese Datei', () => {
    const filters = e2eFiles(['--files=22-session-baum.e2e.mjs'])
    expect(matches(filters, '/repo/tests/e2e/fake/22-session-baum.e2e.mjs')).toBe(true)
    expect(matches(filters, 'C:\\repo\\tests\\e2e\\fake\\22-session-baum.e2e.mjs')).toBe(true)
    expect(matches(filters, '/repo/tests/e2e/fake/22b-session-baum-menue.e2e.mjs')).toBe(false)
    expect(matches(filters, '/repo/tests/e2e/fake/x22-session-baum.e2e.mjs')).toBe(false)
  })

  it('behandelt Sonderzeichen im Namen wörtlich und lässt leere Namen weg', () => {
    expect(matches(fileFilters(['04.e2e.mjs']), '/r/fake/04-e2e-mjs')).toBe(false)
    expect(fileFilters(['', ''])).toBeUndefined()
    expect(e2eFiles(['--files='])).toBeUndefined()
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
