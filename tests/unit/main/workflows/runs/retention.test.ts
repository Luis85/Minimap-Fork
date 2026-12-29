/** Welche beendeten Läufe das Journal behält, und was in die Tagesdateien wandert und zurückkommt (checks/07). */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fileRunArchive } from '@src/main/adapters/run-archive'
import type { RunArchive } from '@src/main/ports/run-archive'
import { settled } from '@src/main/workflows/runs/retention'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createWorkflowRuns } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import type { WorkflowRun } from '@src/shared/workflows/journal'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { memoryAppData } from '@tests/fakes/app-data'

const env = absolutePath('/a')
const HOUR = 60 * 60 * 1000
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
const DAY = 24 * 60 * 60 * 1000
const limits = { always: 2, lastDay: 3 }
const kept = (runs: WorkflowRun[], now = 2 * DAY) =>
  settled(
    runs.map((one) => ({ environment: env, run: one })),
    env,
    now,
    limits
  ).stay.map((one) => one.run.runId)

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
  expect(settled(entries, env, 2 * DAY, limits).stay.map((one) => one.run.runId)).toEqual([
    'fremd',
    'fremd-2',
    'fremd-3',
    'b',
    'c'
  ])
})

it('behält mehr, was im letzten Tag endete, und nennt die Familien, die gehen', () => {
  const runs = [run('a', 1), run('b', 2), run('c', 3), run('d', 4)]
  expect(kept(runs, 10)).toEqual(['b', 'c', 'd'])
  const child = run('kind', 1, { source: { runId: 'a', kind: 'call' } })
  const { leave } = settled(
    [...runs, child].map((one) => ({ environment: env, run: one })),
    env,
    2 * DAY,
    limits
  )
  expect(leave.map(({ at, runs: gone }) => [at, gone.map(({ runId }) => runId)])).toEqual([
    [2, ['b']],
    [1, ['a', 'kind']]
  ])
})

describe('mit Tagesdateien', () => {
  const box = { x: 0, y: 0, width: 20, height: 30 }
  const definition: WorkflowDefinition = {
    ...{ id: 'test', version: '1', name: 'Beispiel', lanes: [] },
    nodes: [
      { ...box, id: 's', kind: 'start' },
      { ...box, id: 'e', kind: 'end' }
    ],
    flows: [{ id: 'one', sourceId: 's', targetId: 'e' }]
  }
  let folder: string
  beforeEach(async () => void (folder = await mkdtemp(join(tmpdir(), 'minimap-laeufe-'))))
  afterEach(() => rm(folder, { recursive: true, force: true, maxRetries: 3 }))

  /** `count` Läufe, je Stunde einer; der letzte endet jetzt. */
  function filled(count: number, over: { archive?: RunArchive; secret?: () => string } = {}) {
    const clock = { at: Date.UTC(2026, 11, 29, 12) - count * HOUR }
    const log = { error: vi.fn() }
    const archive = over.archive ?? fileRunArchive({ folder, log, now: () => clock.at })
    const data = jsonWorkflows(memoryAppData().appData, archive)
    const ended = vi.fn()
    const runs = createWorkflowRuns(data, env, {
      now: () => clock.at,
      ended,
      containsSecret: (text) => !!over.secret?.() && text.includes(over.secret())
    })
    for (let index = 0; index < count; index++) {
      clock.at += HOUR
      expect(runs.start(definition, 'lauf-' + index)).toHaveProperty('run')
    }
    const listed = () => {
      const now = runs.list()
      return 'runs' in now ? now.runs.map(({ runId }) => runId) : now
    }
    const older = (after?: string) => [...(runs.older(after) ?? [])].flat().map(({ runId }) => runId)
    return { runs, archive, ended, listed, older, clock, log }
  }

  it('legt beendete Läufe ab, findet jeden wieder und nennt sie Tag für Tag, der jüngste zuerst', () => {
    const { runs, archive, ended, listed, older } = filled(120)
    expect(listed()).toEqual(Array.from({ length: 50 }, (_, index) => 'lauf-' + (70 + index)))
    expect(ended).toHaveBeenCalledTimes(120)
    expect(older()).toEqual(Array.from({ length: 70 }, (_, index) => 'lauf-' + (69 - index)))
    expect(older('lauf-3')).toEqual(['lauf-2', 'lauf-1', 'lauf-0'])
    expect(runs.older('fehlt')).toBeUndefined()
    expect(archive.days(env)).toHaveLength(4)
    expect(runs.get('lauf-0')).toMatchObject({ run: { runId: 'lauf-0' } })
    expect(runs.get('fehlt')).toEqual({ reason: 'missing' })
    expect(runs.start(definition, 'lauf-0')).toEqual({ reason: 'exists' })
  })

  it('ein Neustart holt den abgelegten Lauf mit seiner Familie zurück, und ein zweiter bleibt verboten', () => {
    const { runs, archive, listed, older } = filled(60)
    expect(runs.restart('lauf-0', 1, 'neu')).toMatchObject({ run: { runId: 'neu' } })
    expect(listed()).toEqual(expect.arrayContaining(['lauf-0', 'neu']))
    expect(archive.find(env, 'lauf-0')).toBeUndefined()
    expect(older()).not.toContain('lauf-0')
    expect(runs.restart('lauf-0', 1, 'noch-einer')).toEqual({ reason: 'duplicate' })
  })

  it('lässt sich nichts ablegen, bleibt alles im Journal', () => {
    const { archive } = filled(0)
    const { listed } = filled(60, { archive: { ...archive, add: () => false } })
    expect(listed()).toHaveLength(60)
  })

  it('ein Geheimnis in einem abgelegten Lauf sperrt nur ihn', () => {
    const hidden = { now: '' }
    const { runs, listed, older } = filled(60, { secret: () => hidden.now })
    hidden.now = 'lauf-0'
    expect(runs.get('lauf-0')).toEqual({ reason: 'sensitive' })
    expect(runs.restart('lauf-0', 1, 'neu')).toEqual({ reason: 'sensitive' })
    expect(older()).toHaveLength(9)
    expect(listed()).toHaveLength(50)
  })
})
