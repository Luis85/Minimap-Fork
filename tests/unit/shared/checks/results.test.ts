/** Was ein Aufrufer aus dem Bericht eines Laufs über den Check erfährt (checks/04). */
import type * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { checkResult, partsWith } from '@src/shared/checks/results'
import type { runReportSchema, runSummarySchema } from '@src/shared/workflows/run-report'

type Report = v.InferOutput<typeof runReportSchema>
type Summary = v.InferOutput<typeof runSummarySchema>

const summary = (over: Partial<Summary> = {}): Summary => ({
  ...{ runId: 'lauf', workflow: { id: 'checks:lint', name: 'Lint', version: 'v1' }, status: 'completed' },
  ...{ startedAt: 1, durationMs: 5, waitedMs: 0, sequence: 3 },
  ...over
})
const step = (name: string, state: Report['steps'][number]['state'], invocationId = 1) => ({
  ...{ invocationId, nodeId: `step-${name}`, state, startedAt: 1, durationMs: 2 }
})
const report = (over: Partial<Report>): Report => ({
  ...{ run: summary(), steps: [], more: false, values: {}, shortened: [] },
  ...over
})
const group = (over: Partial<Summary>) =>
  summary({ workflow: { id: 'checks:alles', name: 'Alles', version: 'v1' }, ...over })

describe('checkResult', () => {
  it.each([
    [0, 'passed'],
    [3, 'failed']
  ])('der Exit-Code %i heißt %s', (exitCode, state) => {
    expect(checkResult(report({ values: { 'script.exitCode': exitCode } }), [], false)).toMatchObject({
      ...{ name: 'lint', exitCode, state, current: false }
    })
  })

  it('ohne Exit-Code gilt ein beendeter Lauf nie als bestanden', () => {
    expect(checkResult(report({}), [], false)?.state).toBe('broken')
    expect(checkResult(report({ run: summary({ status: 'failed' }) }), [], false)?.state).toBe('broken')
  })

  it('die Ausgabe steht nur in der Einzelansicht', () => {
    const values = { 'script.exitCode': 0, 'script.output': 'fertig', 'script.truncated': true }
    expect(checkResult(report({ values }), [], false)).not.toHaveProperty('output')
    expect(checkResult(report({ values }), [], true)).toMatchObject({ output: 'fertig', shortened: true })
  })

  it('ein Lauf eines anderen Workflows gehört zu keinem Check', () => {
    expect(checkResult(report({ run: summary({ workflow: { id: 'liefern', name: 'x' } }) }), [], true)).toBeUndefined()
  })
})

describe('partsWith', () => {
  const running = () =>
    checkResult(
      report({
        run: group({ runId: 'oben', status: 'running' }),
        steps: [step('lint', 'completed'), step('schnell', 'running', 2)],
        values: { 'step-lint.exitCode': 0 }
      }),
      [],
      false
    )!

  it('eine Gruppe hält an, sobald ein Check darunter anhält, auch zwei Ebenen tiefer', () => {
    const runs = [
      summary({ runId: 'mitte', status: 'running', calledBy: 'oben' }),
      summary({ runId: 'unten', status: 'blocked', blockedBy: 'checkout-busy', calledBy: 'mitte' })
    ]
    expect(partsWith(running(), runs)).toMatchObject({
      ...{ state: 'held', blockedBy: 'checkout-busy' },
      steps: [{ state: 'passed' }, { state: 'held' }]
    })
  })

  it('ein fremder angehaltener Lauf ändert nichts', () => {
    const one = running()
    expect(partsWith(one, [summary({ runId: 'fremd', status: 'blocked', calledBy: 'anderer' })])).toEqual(one)
  })

  it('jeder Schritt nennt den Lauf seines Checks, damit sich dessen Ausgabe lesen lässt', () => {
    const { steps } = partsWith(running(), [summary({ runId: 'lint-lauf', calledBy: 'oben' })])
    expect(steps?.map(({ name, run }) => [name, run])).toEqual([
      ['lint', 'lint-lauf'],
      ['schnell', undefined]
    ])
  })
})
