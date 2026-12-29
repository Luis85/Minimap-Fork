/** Wie viele beendete Läufe das Journal behält (checks/07), und welche es nie entfernt. */
import { expect, it } from 'vitest'
import { retained } from '@src/main/workflows/runs/retention'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createWorkflowRuns } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import type { WorkflowRun } from '@src/shared/workflows/journal'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { memoryAppData } from '@tests/fakes/app-data'

const env = absolutePath('/a')
interface Given {
  status?: string
  source?: object
  review?: object
  point?: object
}
const run = (runId: string, at: number, { status = 'completed', source, review, point }: Given = {}) =>
  ({
    ...{ runId, source, review },
    checkpoints: [{ at, ...point, state: { status, pending: [] } }]
  }) as unknown as WorkflowRun
const kept = (runs: WorkflowRun[], limit = 2) =>
  retained(
    runs.map((one) => ({ environment: env, run: one })),
    env,
    limit
  ).map((one) => one.run.runId)

it('behält die jüngsten beendeten und jeden offenen Lauf', () => {
  const runs = [run('alt', 1), run('offen', 0, { status: 'waiting' }), run('b', 2), run('c', 3)]
  expect(kept(runs)).toEqual(['offen', 'b', 'c'])
})

it('entfernt aufgerufene und neu gestartete Läufe nur mit ihrem ersten', () => {
  const child = { source: { runId: 'gruppe', kind: 'call' } }
  const runs = [run('gruppe', 1), run('kind', 1, child), run('b', 2), run('c', 3)]
  expect(kept(runs)).toEqual(['b', 'c'])
  expect(kept([run('gruppe', 1), run('kind', 9, child), run('b', 2), run('c', 3)])).toEqual(['gruppe', 'kind'])
  const open = { ...child, status: 'running' }
  expect(kept([run('gruppe', 1), run('kind', 1, open), run('b', 2), run('c', 3)])).toHaveLength(4)
})

it('behält Läufe, die eine Entscheidung nutzten, und wiederholte Prüfungen', () => {
  const answer = { usedAnswer: { interactionId: 'i', eventId: 'e' } }
  const old = { kind: 'answer', questionId: JSON.stringify({ decision: true, interactionId: 'i' }) }
  const runs = [
    run('nutzt', 1, { point: answer }),
    run('alt-nutzt', 1, { point: old }),
    run('prueft', 1, { review: {} }),
    run('weg', 1),
    run('b', 2),
    run('c', 3)
  ]
  expect(kept(runs)).toEqual(['nutzt', 'alt-nutzt', 'prueft', 'b', 'c'])
})

it('fasst andere Umgebungen nicht an', () => {
  const entries = [
    { environment: '/b', run: run('fremd', 0) },
    { environment: '/b', run: run('fremd-2', 0) },
    { environment: '/b', run: run('fremd-3', 0) },
    ...['a', 'b', 'c'].map((id, at) => ({ environment: env, run: run(id, at) }))
  ]
  expect(retained(entries, env, 2).map((one) => one.run.runId)).toEqual(['fremd', 'fremd-2', 'fremd-3', 'b', 'c'])
})

it('das Journal räumt beim Schreiben auf und meldet vorher jeden beendeten Lauf', () => {
  const box = { x: 0, y: 0, width: 20, height: 30 }
  const definition: WorkflowDefinition = {
    ...{ id: 'test', version: '1', name: 'Beispiel', lanes: [] },
    nodes: [
      { ...box, id: 's', kind: 'start' },
      { ...box, id: 'e', kind: 'end' }
    ],
    flows: [{ id: 'one', sourceId: 's', targetId: 'e' }]
  }
  const ended: string[] = []
  let now = 0
  const runs = createWorkflowRuns(jsonWorkflows(memoryAppData().appData), env, {
    now: () => ++now,
    ended: ({ runId }) => ended.push(runId)
  })
  for (let index = 0; index < 205; index++) runs.start(definition, 'lauf-' + index)
  const listed = runs.list()
  expect('runs' in listed && listed.runs.map(({ runId }) => runId)).toHaveLength(200)
  expect('run' in runs.get('lauf-0')).toBe(false)
  expect('run' in runs.get('lauf-204')).toBe(true)
  expect(ended).toHaveLength(205)
})
