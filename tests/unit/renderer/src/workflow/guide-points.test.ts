import { it, expect } from 'vitest'
import { reviewOverview } from '@src/shared/workflow/review-overview'
import { ticket } from '@tests/unit/builders'
import { manualKey, guidePoints, correctionCriterion } from '@src/renderer/src/workflow/guide-points'
const head = 'a'.repeat(40)
const criterion = { label: 'Zeigt Daten', checked: true }
const item = ticket({ criteria: [criterion] })
const stand = { head, uncommitted: [] }
it('bindet das Urteil an Anforderung und Ergebnis und sperrt abgebrochene Prüfungen', () => {
  const row = reviewOverview(item, stand, false).open[0]!
  expect(manualKey(row, head)).toBeTruthy()
  expect(manualKey(row, null)).toBeUndefined()
  expect(manualKey({ ...row, criterion: { ...criterion, label: 'Andere' } }, head)).not.toEqual(manualKey(row, head))
  const failed = reviewOverview(item, stand, false, {
    checks: new Map([[criterion, [{ source: 'automation', text: 'Test', commit: head, outcome: 'cancelled' }]]])
  })
  expect(manualKey(failed.open[0]!, head)).toBeUndefined()
})
it('stellt die Zusatzänderung als eigenen Befund vor', () => {
  const overview = reviewOverview(item, stand, false, { findings: ['unassigned'] })
  const extra = {
    path: 'package-lock.json',
    from: null,
    source: 'committed' as const,
    decision: undefined,
    explanation: 'Neue Bibliothek'
  }
  expect(guidePoints(item, overview, head, [extra])).toContainEqual(
    expect.objectContaining({ title: extra.path, observed: extra.explanation })
  )
})

it('ordnet geänderte Positionen nur bei eindeutigem vollständigem Kriterium zu', () => {
  const first = { label: 'Erster · Punkt', checked: false }
  const next = { label: 'Zweiter', checked: false }
  const key = '#1 · Erster · Punkt'
  expect(correctionCriterion(key, [next, first])).toBe(1)
  expect(correctionCriterion(key, [first, first])).toBeUndefined()
  expect(correctionCriterion(key, [next])).toBeUndefined()
  expect(correctionCriterion('Zweiter', [next])).toBeUndefined()
})
