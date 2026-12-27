// Endet die App zwischen der abgelehnten Entscheidung und der Fortsetzung, endet der Schritt nach dem Neustart wie ohne
// Absturz als abgelehnt: Sein Fehlerweg (`onError`) läuft nicht, und der Lauf ist nicht erledigt (workflow-board/94).
import { describe, expect, it, vi } from 'vitest'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { refusedByDeadline } from '@src/shared/workflows/journal'
import { onlyTheHuman } from '@src/shared/workflows/human-approval'
import type { FakeDecisions } from '@tests/fakes/workflow-decisions'
import { box, chain, gate, human, next, ok, setup, wait } from './decision-runs.testutil'

/** start → gate → next → end, und bei einem Fehler am Prüfpunkt gate → rescue → end. */
function withErrorPath(id = 'def'): WorkflowDefinition {
  const guarded = human('gate', { completion: 'result', wait, onError: 'fehler' })
  const base = chain(id, [guarded, next])
  return {
    ...base,
    nodes: [...base.nodes, human('rescue', { completion: 'confirmation' })],
    flows: [
      ...base.flows,
      { id: 'fehler', sourceId: 'gate', targetId: 'rescue' },
      { id: 'danach', sourceId: 'rescue', targetId: 'end' }
    ]
  }
}
const plain = (id = 'def') => chain(id, [gate, next])

type World = ReturnType<typeof setup>
type Refuse = [name: string, expired: boolean, refuse: (decisions: FakeDecisions) => void]
const ways: Refuse[] = [
  ['durch den Menschen (andere Option)', false, (d) => d.answer('no')],
  ['durch den Menschen (Ablehnen)', false, (d) => d.decline()],
  ['durch Schließen der Frage', false, (d) => d.close()],
  ['durch die Frist', true, (d) => d.expire()]
]
const paths: [string, typeof plain][] = [
  ['mit onError', withErrorPath],
  ['ohne onError', plain]
]
const cases = paths.flatMap(([path, make]) => ways.map(([way, ...rest]) => [path, way, make, ...rest] as const))

/** Der Monitor schreibt die Ablehnung ins Journal, die Fortsetzung läuft nie. */
function crashAfterRefusal({ journal, step, last }: World, runId: string, expired = false) {
  const { revision, invocationId, questionId = '' } = step(runId)!
  const said = { kind: 'answer', runId, revision, invocationId, questionId, answer: 'refused' } as const
  ok(journal.apply({ ...said, refused: true, ...(expired && { expired }) }, last(runId)!.sequence))
}
const runOf = ({ runs }: World, runId: string) => runs().find((run) => run.runId === runId)!

/** Ein Lauf, dessen Ablehnung im Journal steht; danach begann die App neu. */
async function restarted(definition: WorkflowDefinition, expired: boolean, refuse: (d: FakeDecisions) => void) {
  const world = setup([definition])
  const runId = await world.start()
  await world.waits(runId)
  refuse(world.decisions)
  crashAfterRefusal(world, runId, expired)
  const app = world.open()
  expect(world.step(runId)?.status).toBe('unknown')
  return { ...world, runId, app }
}

describe('Stürzt die App nach der Ablehnung ab, ist der Schritt nach dem Neustart abgelehnt', () => {
  it.each(cases)('%s, %s', async (_path, _way, make, expired, refuse) => {
    const world = await restarted(make(), expired, refuse)
    const { runId, app, ticks, status, step, last, ran, usedBy } = world
    await ticks(app)
    expect(status(runId)).toBe('rejected')
    expect(step(runId)?.status).toBe('rejected')
    expect(last(runId)).toMatchObject({ kind: 'reject' })
    expect(ran).toEqual([])
    expect(usedBy(runId)).toEqual([])
    // Laufmonitor und Bericht nennen die Frist nur, wo sie der Grund war.
    expect(refusedByDeadline(runOf(world, runId), last(runId)!)).toBe(expired)
  })

  it.each(paths)('ohne Absturz endet der Lauf ebenso (%s)', async (_path, make) => {
    const { decisions, start, waits, ticks, status, ran } = setup([make()])
    const runId = await start()
    await waits(runId)
    decisions.answer('no')
    await ticks()
    await vi.waitFor(() => expect(status(runId)).toBe('rejected'))
    expect(ran).toEqual([])
  })

  it.each(ways)('in einem aufgerufenen Workflow, %s: Der Aufrufer geht nicht weiter', async (_way, expired, refuse) => {
    const call: WorkflowNode = {
      ...{ ...box, id: 'aufruf', kind: 'call', calledWorkflowId: 'kind', calledVersion: '1' },
      settings: {
        calledFile: 'kind',
        completion: 'result',
        inputs: [{ name: 'id', type: 'string', binding: 'start.id' }]
      }
    }
    const world = setup([chain('eltern', [call, next]), withErrorPath('kind')])
    const { decisions, open, start, waits, runs, ticks, status, ran } = world
    const parent = await start()
    const called = () => runs().find((run) => run.definition.id === 'kind')?.runId ?? ''
    await vi.waitFor(() => expect(called()).not.toBe(''))
    await waits(called())
    refuse(decisions)
    crashAfterRefusal(world, called(), expired)
    await ticks(open())
    expect(status(called())).toBe('rejected')
    expect(status(parent)).toBe('running')
    expect(ran).toEqual([])
  })

  it('auch ein zweites Fenster im selben Takt schreibt die Ablehnung nur einmal', async () => {
    const world = await restarted(withErrorPath(), false, (d) => d.answer('no'))
    await Promise.all([world.app.tick(), world.open().tick()])
    const kinds = runOf(world, world.runId).checkpoints.map(({ kind }) => kind)
    expect(kinds.filter((kind) => kind === 'reject')).toHaveLength(1)
  })

  it('es zählt, was im Journal steht: eine spätere Freigabe oder eine unlesbare Frage ändern daran nichts', async () => {
    const corrected = await restarted(withErrorPath(), false, (d) => d.answer('no'))
    corrected.decisions.correct('yes')
    await corrected.ticks(corrected.app)
    expect(corrected.status(corrected.runId)).toBe('rejected')
    expect(corrected.ran).toEqual([])
    const unreadable = await restarted(withErrorPath(), false, (d) => d.answer('no'))
    unreadable.decisions.readable = false
    await unreadable.ticks(unreadable.app)
    expect(unreadable.status(unreadable.runId)).toBe('rejected')
  })

  it('die abgelehnte Antwort bleibt ungenutzt: Die Korrektur gibt einen anderen Lauf frei', async () => {
    const world = await restarted(withErrorPath(), false, (d) => d.answer('no'))
    const { app, decisions, start, waits, step, ticks, completed, ran } = world
    await ticks(app)
    decisions.correct('yes')
    const second = await start()
    await waits(second)
    expect(step(second)?.questionId).not.toContain('spent')
    await ticks()
    await completed(second)
    expect(ran.map(({ runId }) => runId)).toEqual([second])
  })

  it('hinter dieser Ablehnung zweigt weiter jeder ab: Niemand gab frei (E319)', async () => {
    const world = await restarted(withErrorPath(), false, (d) => d.answer('no'))
    await world.ticks(world.app)
    const run = runOf(world, world.runId)
    const lineage = { get: () => undefined, calledBy: () => undefined }
    const fork = { kind: 'fork', runId: world.runId, sequence: run.checkpoints.length } as const
    expect(onlyTheHuman(fork, run, lineage)).toBe(false)
  })

  it('der Schritt lässt sich danach wiederholen und fragt neu, wie nach jeder Ablehnung', async () => {
    const world = await restarted(withErrorPath(), false, (d) => d.answer('no'))
    const { app, runId, ticks, last, step, waits } = world
    await ticks(app)
    const { invocationId } = step(runId)!
    ok(await app.control({ kind: 'retry', runId, sequence: last(runId)!.sequence, invocationId }))
    await waits(runId)
  })
})

describe('Nahm der Mensch eine genutzte Freigabe vor dem Neustart zurück, ist der Schritt ebenso abgelehnt', () => {
  it.each(paths)('%s', async (_path, make) => {
    const { decisions, open, start, waits, crashAfterAnswer, ticks, status, ran } = setup([make()])
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(runId, { interactionId: 'release-1', eventId: 'e1' })
    decisions.correct('no')
    await ticks(open())
    expect(status(runId)).toBe('rejected')
    expect(ran).toEqual([])
  })
})

describe('Von Hand als gescheitert melden', () => {
  const report = (world: World, runId: string) => {
    const { invocationId } = world.step(runId)!
    return { kind: 'reconcile', outcome: 'failed', runId, sequence: world.last(runId)!.sequence, invocationId } as const
  }

  it('geht nicht, wo die Ablehnung im Journal steht: Der Fehlerweg liefe sonst doch', async () => {
    const world = await restarted(withErrorPath(), false, (d) => d.answer('no'))
    const { app, runId, step, ticks, status, ran } = world
    expect(await app.control(report(world, runId))).toEqual({ reason: 'denied' })
    expect(step(runId)?.status).toBe('unknown')
    await ticks(app)
    expect(status(runId)).toBe('rejected')
    expect(ran).toEqual([])
  })

  it('geht an einem gestoppten Lauf auch dort: Er läuft nicht weiter und lässt sich danach neu starten', async () => {
    const world = await restarted(withErrorPath(), false, (d) => d.answer('no'))
    const { app, runId, last, status, ran } = world
    ok(await app.control({ kind: 'stop', runId, sequence: last(runId)!.sequence }))
    ok(await app.control(report(world, runId)))
    expect(status(runId)).toBe('stopped')
    expect(ran).toEqual([])
    ok(await app.control({ kind: 'restart', runId, sequence: last(runId)!.sequence }))
  })

  it('geht weiter, wo keine Ablehnung steht, und nimmt dann den Fehlerweg', async () => {
    const world = setup([withErrorPath()])
    const { decisions, open, start, waits, crashAfterAnswer, completed, ran } = world
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(runId)
    const app = open()
    ok(await app.control(report(world, runId)))
    await completed(runId)
    expect(ran.map((one) => one.runId)).toEqual([runId])
  })
})

describe('Journale von vor dieser Regel', () => {
  it('ein Lauf, der nach der Ablehnung über den Fehlerweg zu Ende ging, bleibt erledigt', async () => {
    const world = await restarted(withErrorPath(), true, (d) => d.expire())
    const { journal, runId, step, last, runs, status, open, ticks, ran } = world
    const at = () => ({ runId, revision: last(runId)!.state.revision })
    const { invocationId } = step(runId)!
    ok(journal.apply({ ...at(), kind: 'reconcile', invocationId, outcome: 'failed' }, last(runId)!.sequence))
    const rescue = last(runId)!.state.pending[0]!
    expect(rescue.nodeId).toBe('rescue')
    ok(journal.apply({ ...at(), kind: 'complete', invocationId: rescue.invocationId }, last(runId)!.sequence))
    const before = runs()
    await ticks(open())
    expect(status(runId)).toBe('completed')
    expect(runs()).toEqual(before)
    expect(ran).toEqual([])
    // Der Bericht nennt die Frist auch dort noch, wo der Schritt als gescheitert endete.
    const run = runOf(world, runId)
    expect(
      refusedByDeadline(
        run,
        run.checkpoints.find(({ kind }) => kind === 'reconcile')!
      )
    ).toBe(true)
  })

  it('nennt es weder Ablehnung noch genutzte Antwort, endet der Schritt nach der Frist als gescheitert', async () => {
    const { decisions, open, start, waits, crashAfterAnswer, ticks, last } = setup()
    const runId = await start()
    await waits(runId)
    crashAfterAnswer(runId)
    decisions.expire()
    await ticks(open())
    expect(last(runId)).toMatchObject({ kind: 'reconcile', outcome: 'failed' })
  })
})
