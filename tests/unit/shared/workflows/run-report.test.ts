/** Ein Lauf in Kurzform aus seinen Prüfpunkten (checks/10). */
import { describe, expect, it } from 'vitest'
import type { MonitoredRun } from '@src/shared/contract/workflow-runs'
import { startWorkflow } from '@src/shared/workflows/engine'
import { pullOriginSchema } from '@src/shared/workflows/pull-origin'
import { REPORT_ROWS, reportRun, summarizeRun } from '@src/shared/workflows/run-report'
import * as v from 'valibot'
import { graph, next, node, ok, ref } from './engine/graph.testutil'

const outputs = [{ name: 'exitCode', type: 'number' }]
const definition = graph(
  [{ ...node('test', 'service', { outputs }), name: 'Tests' }, node('x', 'exclusive'), node('melden')],
  ['s|test', 'test|x', 'x|e|test.exitCode == 0', 'x|melden', 'melden|e']
)
type Point = MonitoredRun['run']['checkpoints'][number]

function begin(): MonitoredRun {
  const { state, commands } = ok(startWorkflow(definition, 'lauf'))
  const issued = commands.map((one) => one.invocationId)
  const point: Point = { sequence: 1, at: 1000, kind: 'start', issued, state }
  return { usage: [], run: { runId: 'lauf', definition, checkpoints: [point] } }
}
/** Der offene Schritt endet um `at` mit diesem Exit-Code. */
function complete({ run }: MonitoredRun, at: number, exitCode: number): MonitoredRun {
  const last = run.checkpoints.at(-1)!
  const event = { kind: 'complete' as const, ...ref(last.state), outputs: { exitCode } }
  const { state, commands } = next(definition, last.state, event)
  const issued = commands.map((one) => one.invocationId)
  const { invocationId } = event
  const point: Point = { sequence: last.sequence + 1, at, kind: 'complete', invocationId, issued, state }
  return { usage: [], run: { ...run, checkpoints: [...run.checkpoints, point] } }
}

describe('Ein Lauf in Kurzform', () => {
  it('ein durchgefallener Befehl beendet den Schritt, und die Bedingung führt den anderen Weg', () => {
    const report = reportRun(complete(begin(), 4000, 1), 9000)
    expect(report).toMatchObject({
      run: { status: 'running', startedAt: 1000, durationMs: 8000, sequence: 2 },
      steps: [
        { nodeId: 'test', name: 'Tests', state: 'completed', startedAt: 1000, endedAt: 4000, durationMs: 3000 },
        { nodeId: 'melden', state: 'running', startedAt: 4000, durationMs: 5000 }
      ],
      values: { 'test.exitCode': 1 }
    })
    expect(report?.run).not.toHaveProperty('endedAt')
    const passed = reportRun(complete(begin(), 4000, 0), 9000)
    expect(passed).toMatchObject({ run: { status: 'completed', endedAt: 4000, durationMs: 3000 } })
    expect(passed?.steps.map(({ nodeId }) => nodeId)).toEqual(['test'])
  })

  it('zählt einen Halt durch Minimap nicht als Laufzeit', () => {
    const made = begin()
    const [first] = made.run.checkpoints
    const halt: Point['halt'] = { reason: 'fastlane', phase: 'halted', sessions: [] }
    const paused: Point = { ...first!, sequence: 2, at: 2000, kind: 'pause', issued: [], halt }
    paused.state = { ...first!.state, status: 'paused' }
    const resumed: Point = { ...first!, sequence: 3, at: 7000, kind: 'resume', issued: [] }
    made.run.checkpoints.push(paused, resumed)
    const report = reportRun(complete(made, 8000, 0), 9000)
    expect(report?.run.durationMs).toBe(2000)
    expect(report?.steps[0]?.durationMs).toBe(2000)
  })

  it('nennt getrennt, wie lange er auf jemanden wartete', () => {
    const made = begin()
    const [first] = made.run.checkpoints
    const held: Point = { ...first!, sequence: 2, at: 2000, kind: 'blocked', issued: [] }
    held.state = { ...first!.state, status: 'blocked' }
    made.run.checkpoints.push(held)
    expect(summarizeRun(made, 9000)).toMatchObject({ durationMs: 8000, waitedMs: 7000 })
    made.run.checkpoints.push({ ...first!, sequence: 3, at: 5000, kind: 'retry', issued: [] })
    expect(summarizeRun(made, 9000)).toMatchObject({ durationMs: 8000, waitedMs: 3000 })
  })

  it('kürzt lange Texte auf ihr Ende und nennt sie', () => {
    const made = begin()
    made.run.checkpoints[0]!.state.values = { 'test.output': 'x'.repeat(9000) + 'Ende', kurz: 'ja' }
    const report = reportRun(made, 2000)
    expect(report?.shortened).toEqual(['test.output'])
    expect(String(report?.values['test.output'])).toMatch(/^x{7996}Ende$/)
    expect(report?.values['kurz']).toBe('ja')
  })

  it('gibt Schritte seitenweise heraus', () => {
    const made = begin()
    const [first] = made.run.checkpoints
    const pending = first!.state.pending[0]!
    const ids = Array.from({ length: REPORT_ROWS + 5 }, (_, index) => index + 1)
    first!.issued = ids
    first!.state = { ...first!.state, pending: ids.map((invocationId) => ({ ...pending, invocationId })) }
    const page = reportRun(made, 2000)
    expect(page).toMatchObject({ more: true })
    expect(page?.steps).toHaveLength(REPORT_ROWS)
    const rest = reportRun(made, 2000, page?.steps.at(-1)?.invocationId)
    expect(rest?.steps).toHaveLength(5)
    expect(rest?.more).toBe(false)
  })

  it('nennt Aufrufer und Pull Request', () => {
    const { run, usage } = begin()
    const source = { runId: 'eltern', sequence: 1, kind: 'call' as const }
    const pull = v.parse(pullOriginSchema, { number: '7', branch: 'b' })
    const summary = summarizeRun({ usage, run: { ...run, source, pull } }, 2000)
    expect(summary).toMatchObject({ calledBy: 'eltern', pull: '7' })
  })
})
