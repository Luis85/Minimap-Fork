/** Die Schreibablehnung meldet eine Akte, niemals einen absoluten Pfad. */
import { expect, it } from 'vitest'
import { safeParse } from 'valibot'
import { pullRequests } from '@src/shared/contract/pull-requests'

it('transportiert Feld und relativen Dateinamen über den Vertrag', () => {
  const reply = {
    reason: 'damaged',
    damage: { kind: 'not-kept', file: '.minimap/pull-requests/pr-x.md', field: '1.10' }
  }
  expect(safeParse(pullRequests.change.output, reply)).toMatchObject({ success: true, output: reply })
})

it.each(['/ein/ordner/pr-x.md', 'C:\\Ordner\\pr-x.md'])('lehnt einen absoluten Dateinamen ab', (file) => {
  const result = safeParse(pullRequests.change.output, {
    reason: 'damaged',
    damage: { kind: 'not-kept', file, field: '1.10' }
  })
  expect(result.success).toBe(false)
})

it.each(['PR_7.md', `${'a'.repeat(256)}.md`])('akzeptiert erlaubte IDs mit freiem Schlüsselpfad', (name) => {
  const reply = {
    reason: 'damaged',
    damage: { kind: 'not-kept', file: `.minimap/pull-requests/${name}`, field: 'Freier Schlüssel.intern_1.10' }
  }
  expect(safeParse(pullRequests.change.output, reply)).toMatchObject({ success: true, output: reply })
})

it.each(['.minimap/pull-requests/../andere.md', '.minimap/pull-requests/zweite/datei.md'])(
  'lehnt einen zusätzlichen Pfadteil ab',
  (file) => {
    expect(
      safeParse(pullRequests.change.output, {
        reason: 'damaged',
        damage: { kind: 'not-kept', file, field: '1.10' }
      }).success
    ).toBe(false)
  }
)

it('übernimmt bei einer anderen Fehlerart keine Dateidetails', () => {
  expect(
    safeParse(pullRequests.change.output, {
      reason: 'conflict',
      damage: { kind: 'not-kept', file: '.minimap/pull-requests/pr-x.md', field: '0042' }
    }).success
  ).toBe(false)
})
