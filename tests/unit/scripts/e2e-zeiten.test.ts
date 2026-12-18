// Neue E2E-Zeiten als Issue (testing/109): scripts/nachtlauf/zeiten-melden.mjs meldet sie nachts,
// `npm run e2e:zeiten` (scripts/dev/e2e-zeiten.mjs) übernimmt sie aus den Läufen.
import { describe, expect, it } from 'vitest'
import {
  TIMINGS_LABEL,
  openIssueNumber,
  parseParts,
  parseRunIds,
  planTimingsIssue,
  timingsArtifacts
} from '../../../scripts/lib/e2e-zeiten.mjs'

describe('Läufe für npm run e2e:zeiten', () => {
  it('nimmt IDs und Links auf Läufe, mehrere für den Median über die Läufe', () => {
    expect(parseRunIds(['50296411133', 'https://github.com/o/r/actions/runs/50296417463/job/1'])).toEqual([
      50296411133, 50296417463
    ])
  })

  it('verlangt mindestens einen Lauf und lehnt alles andere ab', () => {
    expect(parseRunIds([])).toEqual({ reason: 'missing-run' })
    expect(parseRunIds(['50296411133', '#108'])).toEqual({ reason: 'invalid-run', value: '#108' })
  })

  it('lädt nur die Diagnose-Artefakte der Linux-Teile, nicht die weiteren Stufen und andere Systeme', () => {
    expect(
      timingsArtifacts([
        'electron-e2e-diagnostics-linux-2',
        'electron-e2e-diagnostics-linux-stages',
        'e2e-build-linux',
        'electron-e2e-diagnostics-linux-1',
        'electron-e2e-diagnostics-macos-1',
        'electron-e2e-diagnostics-linux-3'
      ])
    ).toEqual([
      'electron-e2e-diagnostics-linux-1',
      'electron-e2e-diagnostics-linux-2',
      'electron-e2e-diagnostics-linux-3'
    ])
  })
})

describe('Issue mit den neuen Zeiten', () => {
  const run = { id: 50296411133, url: 'https://github.com/o/r/actions/runs/50296411133' }
  const shift = { before: [159, 162, 157], after: [170, 150, 158], shift: 7 }

  it('liest die Teile aus den Ausgaben von e2e-timings.mjs; unlesbar ergibt nichts', () => {
    expect(parseParts('159,162,157')).toEqual([159, 162, 157])
    expect(parseParts('')).toBeUndefined()
    expect(parseParts('159,x')).toBeUndefined()
  })

  it('nimmt das älteste offene Issue mit dem Label, sonst keins', () => {
    expect(openIssueNumber('412\n398\n')).toBe(398)
    expect(openIssueNumber('\n')).toBeUndefined()
    expect(openIssueNumber('kaputt')).toBeUndefined()
  })

  it('legt ohne offenes Issue eins an: Verschiebung je Teil, Lauf und der Befehl zum Übernehmen', () => {
    const plan = planTimingsIssue(undefined, shift, run)
    expect(plan).toMatchObject({ action: 'create', title: 'E2E-Zeiten nachziehen' })
    expect(plan.body).toContain('| 1 | 159 s | 170 s | +7 % |')
    expect(plan.body).toContain('| 2 | 162 s | 150 s | −7 % |')
    expect(plan.body).toContain('| 3 | 157 s | 158 s | +1 % |')
    expect(plan.body).toContain(run.url)
    expect(plan.body).toContain('npm run e2e:zeiten -- 50296411133')
    expect(plan.body).toContain('testing/109')
  })

  it('ergänzt ein offenes Issue als Kommentar, statt ein zweites anzulegen', () => {
    const plan = planTimingsIssue(398, shift, run)
    expect(plan).toMatchObject({ action: 'comment', number: 398 })
    expect(plan.body).toContain('| 1 | 159 s | 170 s | +7 % |')
    expect(plan.body).toContain('npm run e2e:zeiten -- 50296411133')
  })

  it('hat ein eigenes Label: nachtlauf:tickets übernimmt es nicht als Bug', () => {
    expect(TIMINGS_LABEL).toBe('e2e-zeiten')
  })
})
