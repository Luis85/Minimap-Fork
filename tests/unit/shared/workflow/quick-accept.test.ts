import { it, expect } from 'vitest'
import { readCheckPlan } from '@src/shared/workflow/check-plan'
import { reviewDecision } from '@src/shared/workflow/review-decision'
import { quickRuns } from '@src/shared/workflow/quick-accept'
const head = 'b'.repeat(40)
const criterion = { label: 'ok', checked: true, plan: readCheckPlan('standard · Prüfen · workflow:check@v1') }
const pass = { source: 'automation' as const, outcome: 'passed' as const, runId: 'one', text: 'Test', commit: head }
const clean = { head, uncommitted: [] }
it('verlangt ausschließlich eindeutige aktuelle automatische Nachweise', () => {
  const checks = new Map([[criterion, [pass]]])
  expect(quickRuns(reviewDecision([criterion], clean, { checks }))).toEqual(['one'])
  expect(quickRuns(reviewDecision([], clean))).toBeUndefined()
  expect(quickRuns(reviewDecision([criterion], null, { checks }))).toBeUndefined()
  for (const reason of [
    'unassigned',
    'question',
    'correction',
    'running',
    'protection',
    'changedScope',
    'unknown'
  ] as const)
    expect(quickRuns(reviewDecision([criterion], clean, { checks, findings: [reason] }))).toBeUndefined()
  for (const entry of [
    { ...pass, source: 'human' as const },
    { ...pass, outcome: 'failed' as const },
    { ...pass, commit: 'a'.repeat(40) }
  ])
    expect(
      quickRuns(reviewDecision([criterion], clean, { checks: new Map([[criterion, [pass, entry]]]) }))
    ).toBeUndefined()
})
