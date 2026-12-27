// Fragt ein Lauf mit mehreren Schritten dieselbe Entscheidung ab, gilt eine Antwort, die er vor der Frist genutzt hat, auch
// danach für seine weiteren Schritte (E332, workflow-board/96). Für andere Läufe und für Antworten, die er nicht genutzt hat,
// gilt die Frist (E334, E357, ./decision-deadline.test.ts).
import { describe, expect, it, vi } from 'vitest'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { box, chain, gate, human, next, ok, setup, wait } from './decision-runs.testutil'

const answer = { interactionId: 'release-1', eventId: 'e1' }
const gate2 = human('gate2', { completion: 'result', wait })
const fixed2 = human('gate2', { completion: 'result', wait: { ...wait, interactionId: 'release-1' } })
const twoGates = (second = gate2) => [chain('def', [gate, second, next])]

type World = ReturnType<typeof setup>
const pendingAt = ({ last }: World, runId: string, nodeId: string) =>
  last(runId)?.state.pending.find((one) => one.nodeId === nodeId)
const waitsAt = (world: World, runId: string, nodeId: string) =>
  vi.waitFor(() => expect(pendingAt(world, runId, nodeId)?.status).toBe('waiting'))
const expired = ({ runs }: World, runId: string) =>
  runs()
    .find((run) => run.runId === runId)!
    .checkpoints.filter((point) => point.expired)

/** Der Lauf nutzt die Antwort am ersten Schritt, der zweite wartet; `timed`: Der Port weiß, wann eine Antwort kam. */
async function atSecond(definitions: WorkflowDefinition[] = twoGates(), timed = false) {
  const world = setup(definitions, timed)
  const runId = await world.start()
  await world.waits(runId)
  world.decisions.answer('yes')
  await world.monitor.tick()
  await waitsAt(world, runId, 'gate2')
  return { ...world, runId }
}

async function refusedAtSecond(world: World, runId: string) {
  await vi.waitFor(() => expect(world.status(runId)).toBe('rejected'))
  expect(expired(world, runId)).toHaveLength(1)
  expect(world.ran).toEqual([])
}

/** start → split → [gate → next] ∥ [gate2 → next2] → end */
function parallel(): WorkflowDefinition {
  const base = chain('def', [gate, gate2, next, human('next2', { completion: 'confirmation' })])
  const split: WorkflowNode = { ...box, id: 'split', kind: 'parallel' }
  const pairs = ['start>split', 'split>gate', 'split>gate2', 'gate>next', 'gate2>next2', 'next>end', 'next2>end']
  const flows = pairs.map((pair, at) => {
    const [sourceId = '', targetId = ''] = pair.split('>')
    return { id: `p${at}`, sourceId, targetId }
  })
  return { ...base, nodes: [...base.nodes, split], flows }
}

describe('Was ein Lauf vor der Frist genutzt hat, gilt nach ihr auch für seine weiteren Schritte zur selben Frage', () => {
  it('läuft sie ab, während der zweite Schritt wartet, geht der Lauf zu Ende', async () => {
    const world = await atSecond()
    world.decisions.expire()
    await world.ticks()
    await world.completed(world.runId)
    expect(world.ran.map(({ runId }) => runId)).toEqual([world.runId])
    expect(new Set(world.usedBy(world.runId))).toEqual(new Set(['e1']))
    expect(expired(world, world.runId)).toEqual([])
  })

  it('auch wenn er den zweiten Schritt erst nach der Frist und einem Neustart erreicht', async () => {
    const world = setup(twoGates())
    const runId = await world.start()
    await world.waits(runId)
    world.decisions.answer('yes')
    world.crashAfterAnswer(runId, answer)
    world.decisions.expire()
    const restarted = world.open()
    await restarted.tick()
    await waitsAt(world, runId, 'gate2')
    await world.ticks(restarted)
    await world.completed(runId)
    expect(world.ran).toHaveLength(1)
  })

  it('auch für einen parallelen Zweig, der im selben Takt nicht mehr dran war', async () => {
    const world = await atSecond([parallel()])
    expect(world.usedBy(world.runId)).toEqual(['e1'])
    world.decisions.expire()
    await world.ticks()
    await world.completed(world.runId)
    expect(world.ran).toHaveLength(2)
  })

  it('auch für denselben Schritt in der nächsten Runde einer Schleife', async () => {
    const base = chain('def', [gate, { ...box, id: 'again', kind: 'exclusive' }])
    const back = { id: 'back', sourceId: 'again', targetId: 'gate', condition: 'start.id == "release-1"' }
    const world = setup([{ ...base, flows: [...base.flows, back] }])
    const runId = await world.start()
    await world.waits(runId)
    const first = world.step(runId)!.invocationId
    world.decisions.answer('yes')
    await world.monitor.tick()
    await vi.waitFor(() => {
      expect(world.step(runId)?.status).toBe('waiting')
      expect(world.step(runId)?.invocationId).not.toBe(first)
    })
    world.decisions.expire()
    await world.monitor.tick()
    await vi.waitFor(() => expect(world.usedBy(runId)).toEqual(['e1', 'e1']))
    expect(expired(world, runId)).toEqual([])
  })
})

describe('Was er nicht genutzt hat, gibt auch seinem zweiten Schritt nach der Frist nichts frei', () => {
  it('bei fester ID zählt die Antwort nicht, die beim Fragen schon galt', async () => {
    const world = await atSecond(twoGates(fixed2))
    expect(pendingAt(world, world.runId, 'gate2')?.questionId).toContain('"spent":"e1"')
    world.decisions.expire()
    await world.ticks()
    await refusedAtSecond(world, world.runId)
  })

  it.each<[string, (world: World) => void]>([
    ['eine Korrektur, die er noch nicht genutzt hat', ({ decisions }) => decisions.correct('yes')],
    ['eigener Text nach der genutzten Antwort', ({ decisions }) => decisions.custom('Danke')],
    ['eine neue Fassung nach der genutzten Antwort', ({ decisions }) => decisions.revise()]
  ])('%s', async (_name, comes) => {
    const world = await atSecond()
    comes(world)
    world.decisions.expire()
    await world.ticks()
    await refusedAtSecond(world, world.runId)
  })

  it('ein anderer wartender Lauf bleibt abgelehnt', async () => {
    const world = setup(twoGates())
    const both = [await world.start(), await world.start()]
    for (const runId of both) await world.waits(runId)
    world.decisions.answer('yes')
    await world.monitor.tick()
    const mine = both.find((runId) => world.usedBy(runId).length > 0)!
    const other = both.find((runId) => runId !== mine)!
    await waitsAt(world, mine, 'gate2')
    world.decisions.expire()
    await world.ticks()
    await world.completed(mine)
    await vi.waitFor(() => expect(world.status(other)).toBe('rejected'))
    expect(world.usedBy(other)).toEqual([])
    expect(world.ran.map(({ runId }) => runId)).toEqual([mine])
  })
})

describe('Ein älteres Journal nennt nicht, welche Antwort der erste Schritt nutzte', () => {
  /** Der erste Schritt ging ohne genannte Antwort weiter, der zweite wartet; dann ist die Frist um. */
  async function old(timed: boolean, correct = false) {
    const world = setup(twoGates(), timed)
    const runId = await world.start()
    await world.waits(runId)
    world.decisions.answer('yes')
    world.tick()
    world.passUnnamed(runId)
    const { revision, invocationId } = pendingAt(world, runId, 'gate2')!
    const questionId = JSON.stringify({ decision: true, interactionId: 'release-1' })
    const asks = { kind: 'ask', runId, revision, invocationId, questionId } as const
    ok(world.journal.apply(asks, world.last(runId)!.sequence))
    world.tick()
    if (correct) world.decisions.correct('yes')
    world.decisions.expire()
    await world.ticks()
    return { ...world, runId }
  }

  it('kam die Antwort sicher davor, gilt sie nach der Frist auch für den zweiten', async () => {
    const world = await old(true)
    await world.completed(world.runId)
    expect(world.ran).toHaveLength(1)
  })

  it('kam sie erst danach, gilt sie für den zweiten auch: Er wartete schon auf sie (E357)', async () => {
    const world = await old(true, true)
    await world.completed(world.runId)
    expect(new Set(world.usedBy(world.runId))).toEqual(new Set(['e2']))
  })

  it('ist nicht bekannt, wann sie kam, ist der zweite abgelehnt', async () => {
    const world = await old(false)
    await refusedAtSecond(world, world.runId)
  })
})
