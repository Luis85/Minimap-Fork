import { describe, expect, it } from 'vitest'
import { withConfirmations, type GuidedReview } from '@src/renderer/src/composables/use-guided-review'
import type { Criterion, Ticket } from '@src/shared/workflow/model'
import type { GuidePoint } from '@src/renderer/src/workflow/guide-points'

const criterion = { label: 'Speichert' } as Criterion
const ticket = { criteria: [criterion] } as Ticket

function guide(points: Partial<GuidePoint>[]): GuidedReview {
  return { points, mark: () => 'confirmed' } as unknown as GuidedReview
}

/** So beginnt die Bestätigung eines Punkts: mit dem Commit, für den sie gilt (`manualKey`). */
const confirmed = (head: string) => JSON.stringify([head, 0])

describe('withConfirmations', () => {
  it('ergänzt eine bestätigte manuelle Prüfung als Beleg für das Kriterium', () => {
    const result = withConfirmations({}, guide([{ index: 0, confirmation: confirmed('abc') }]), ticket, 'abc')
    expect(result.checks.get(criterion)).toEqual([expect.objectContaining({ source: 'human', commit: 'abc' })])
  })

  it('überspringt einen Prüfpunkt, dessen Kriterium nicht mehr existiert', () => {
    const result = withConfirmations({}, guide([{ index: 3, confirmation: confirmed('abc') }]), ticket, 'abc')
    expect([...result.checks.keys()]).toEqual([])
  })

  it.each(['neu', 'ab', null])('übernimmt die Bestätigung eines anderen Commits nicht (%s)', (head) => {
    const result = withConfirmations({}, guide([{ index: 0, confirmation: confirmed('abc') }]), ticket, head)
    expect([...result.checks.keys()]).toEqual([])
  })
})
