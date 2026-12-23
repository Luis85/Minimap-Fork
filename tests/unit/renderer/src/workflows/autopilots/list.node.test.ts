import * as v from 'valibot'
import { pullOriginSchema } from '@src/shared/workflows/pull-origin'
import { describe, expect, it } from 'vitest'
import type { MonitoredRun, TriggerStatus } from '@src/shared/contract/workflow-runs'
import type { EngineState } from '@src/shared/workflows/engine'
import type { Trigger } from '@src/shared/workflows/triggers'
import type { Entry } from '@src/shared/workflows/autopilots/library'
import { isOn, listAutopilots } from '@src/shared/workflows/autopilots/list'
import { githubLine, runLine, stateLine } from '@src/renderer/src/workflows/autopilots/lines'
import { workflow } from '@tests/support/autopilot-world'

const moved: Trigger = { kind: 'event', event: 'ticket.moved' }
const entry = (id: string, version?: string, trigger: Trigger = moved, archived = false): Entry => ({
  id,
  name: id,
  file: id + (version ?? ''),
  revision: '1',
  archived,
  trigger,
  preview: { nodes: [], flows: [] },
  ...(version && { version })
})
type Activation = TriggerStatus['entries'][number]
const active = (id: string, version = 'v1', more: Partial<Activation> = {}): Activation => ({
  id,
  version,
  file: id + version,
  status: 'active',
  parallel: 1,
  queued: 0,
  next: 0,
  missed: 0,
  ...more
})

function run(id: string, status: EngineState['status'], at: number, more: Partial<EngineState> = {}, trigger = {}) {
  const state: EngineState = {
    runId: 'r' + at,
    revision: 1,
    workflowId: id,
    sequence: 1,
    steps: 1,
    limits: { maxSteps: 1, maxParallel: 1 },
    values: {},
    initial: { 'start.pr': '341' },
    status,
    completed: [],
    tokens: [],
    pending: [],
    ...more
  }
  const definition = { ...workflow(id, { trigger }), id, version: 'v1' }
  const point = { sequence: 1, kind: 'start' as const, issued: [], state }
  const checkpoints: MonitoredRun['run']['checkpoints'] = [
    { ...point, at },
    { ...point, at: at + 10 }
  ]
  const occurrence = { key: 'k', lineage: [] }
  return { usage: [], run: { runId: state.runId, definition, occurrence, checkpoints } } satisfies MonitoredRun
}
const pending = (questionId: string): EngineState['pending'] => [
  { runId: 'r', revision: 1, invocationId: 1, nodeId: 'step', tokenId: 1, status: 'waiting', questionId }
]

describe('Autopiloten der Umgebung', () => {
  it('nimmt jeden Workflow, dessen neueste Fassung nicht von Hand startet, außer archivierten', () => {
    const items = [
      entry('b', 'v1'),
      entry('a', 'v1', { kind: 'manual' }),
      entry('a', 'v10', { kind: 'git' }),
      entry('von-hand', 'v2', { kind: 'manual' }),
      entry('von-hand', 'v1'),
      entry('nur-entwurf'),
      entry('archiviert', 'v1'),
      entry('archiviert', undefined, moved, true)
    ]
    const rows = listAutopilots(items, [], [])
    expect(rows.map(({ id, entry: { version }, state }) => [id, version, state])).toEqual([
      ['a', 'v10', 'off'],
      ['b', 'v1', 'off']
    ])
  })

  it.each<[string, Activation, string, boolean]>([
    ['aktiv', active('a'), 'wartet', true],
    ['Nachholen offen', active('a', 'v1', { status: 'waiting' }), 'braucht dich', true],
    ['alte Fassung aktiv', active('a', 'v0'), 'ausgesetzt · neue Fassung', false],
    ['andere Rechte', active('a', 'v1', { status: 'paused', reason: 'rights' }), 'ausgesetzt · andere Rechte', false],
    ['ohne Grund', active('a', 'v1', { status: 'paused' }), 'ausgesetzt · nicht startbar', false]
  ])('sagt den Zustand als Wort: %s', (_, activation, word, on) => {
    const [row] = listAutopilots([entry('a', 'v1')], [activation], [])
    expect(row && stateLine(row)).toBe(word)
    expect(row && isOn(row)).toBe(on)
  })

  it('zeigt, was dich braucht, vor dem, was läuft, und sonst den letzten Lauf', () => {
    const state = (...runs: MonitoredRun[]) => listAutopilots([entry('a', 'v1')], [active('a')], runs)[0]
    const watching = JSON.stringify({ wait: true, stamp: '', due: 0 })
    expect(state(run('a', 'running', 1), run('b', 'failed', 2))?.state).toBe('running')
    expect(state(run('a', 'waiting', 1, { pending: pending(watching) }))?.state).toBe('running')
    const own = { runId: 'r', revision: 1, invocationId: 1, nodeId: 'step', sessionId: 'abc' }
    const checking = JSON.stringify({ facts: true, ...own, since: 1, due: 2 })
    expect(state(run('a', 'waiting', 1, { pending: pending(checking) }))?.state).toBe('running')
    expect(state(run('a', 'waiting', 1, { pending: pending(JSON.stringify(own)) }))?.state).toBe('needs-you')
    expect(state(run('a', 'running', 2), run('a', 'waiting', 1, { pending: pending('Gut so?') }))?.state).toBe(
      'needs-you'
    )
    expect(state(run('a', 'completed', 1), run('a', 'completed', 5))?.run).toEqual({
      phase: 'finished',
      at: 15,
      pull: undefined
    })
  })

  it('zeigt Läufe von Hand nicht als Lauf des Autopiloten', () => {
    const { usage, run: manual } = run('a', 'running', 1)
    const { occurrence: _occurrence, ...rest } = manual
    expect(listAutopilots([entry('a', 'v1')], [active('a')], [{ usage, run: rest }])[0]).toMatchObject({
      state: 'waiting',
      run: undefined
    })
  })

  it('nennt den Pull Request, wenn der Auslöser seine Nummer an den Lauf gab', () => {
    const trigger = { kind: 'event', event: 'pull-requests.merged', inputs: { pr: 'number' } }
    const [row] = listAutopilots([entry('a', 'v1')], [active('a')], [run('a', 'running', 1, {}, trigger)])
    expect(row?.run?.pull).toBe(341)
    expect(row?.run && runLine(row.run, 'Suche', 1 + 24 * 60_000)).toBe('PR 341 · Suche · gestartet vor 24 Min.')
  })
})

it('sagt, wann Minimap GitHub las und warum es scheiterte', () => {
  expect(githubLine({ on: true, at: 0 }, 1000)).toBe('GitHub · eben gelesen')
  expect(githubLine({ on: true, at: 0, reason: 'signed-out' }, 300_000)).toBe(
    'GitHub · nicht angemeldet · gelesen vor 5 Min.'
  )
  expect(githubLine({ on: true, at: null, reason: 'offline' }, 0)).toBe('GitHub · offline')
})

it('ein Lauf, der nur auf das Fenster wartet, läuft; sein Pull Request steht am Lauf (workflows/74)', () => {
  const rejected = pending('').map(({ questionId: _, ...entry }) => ({ ...entry, status: 'rejected' as const }))
  const item = run('a', 'blocked', 1, { pending: rejected })
  const { checkpoints } = item.run
  const held = (blockedBy: 'window' | 'worktree-changed') => {
    const last = checkpoints.map((point) => ({ ...point, blockedBy }))
    const pull = v.parse(pullOriginSchema, { number: '7', branch: 'feature/7' })
    return listAutopilots(
      [entry('a', 'v1')],
      [active('a')],
      [{ ...item, run: { ...item.run, pull, checkpoints: last } }]
    )
  }
  expect(held('window')[0]).toMatchObject({ state: 'running', run: { pull: 7 } })
  expect(held('worktree-changed')[0]).toMatchObject({ state: 'needs-you' })
})
