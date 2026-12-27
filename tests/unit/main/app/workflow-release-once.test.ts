/**
 * Eine Freigabe gilt nur für einen Lauf (E322, workflow-board/94), durch das Tor je Weg zu derselben Entscheidung und je Art
 * von Aufrufer: abzweigen vor der Freigabe, neu starten, ein neuer Start mit der alten Kennung. Auch der Mensch bekommt den
 * freigegebenen Schritt erst nach einer neuen Antwort noch einmal.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RecognizedCaller } from '@src/main/agent-api'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { createFakeDecisions } from '@tests/fakes/workflow-decisions'
import { codex, ownAgent, owner } from '@tests/support/agent-api-example'
import { grantOf } from '@tests/support/granted-runs'
import { gateOfBoard } from '@tests/support/window-operations'
import { ok, root, runsWorld, service, workflow } from '../workflow/runs/runs-harness'
import { servicesOf, statusOf } from './workflow-steering.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const callers = [
  ['der Mensch', { ...owner, environment: root } as unknown as RecognizedCaller],
  ['ein Minimap-Agent', { ...ownAgent, environment: root }],
  ['ein fremder Client', { ...codex, environment: root }]
] as const

const TICKS = 20_000

/** `prep` ermittelt die Entscheidung, `gate` wartet auf sie, `danach` ist der Schritt, um den es geht. */
async function approvedOnce() {
  const wait = { kind: 'decision', interactionId: '{{prep.id}}', approve: ['yes'] }
  const gate: WorkflowNode = { ...service('gate'), kind: 'human', settings: { completion: 'result', wait } }
  const prep = service('prep')
  prep.settings = { ...prep.settings, outputs: [{ name: 'id', type: 'string' }] }
  const definition = workflow([prep, gate, service('danach')])
  definition.settings = { startFields: [{ name: 'id', type: 'string' }] }
  const decisions = createFakeDecisions(root)
  const world = await runsWorld(definition, {}, () => ({
    contributions: {
      workflowDecisions: () => decisions.port,
      pullRequestFacts: () => undefined,
      pullRequestClaims: () => undefined
    }
  }))
  const ran: string[] = []
  world.execute.mockImplementation(async ({ node, run }) => {
    ran.push(node.id)
    const id = run.checkpoints.at(-1)?.state.values['start.id'] ?? 'release-1'
    return { value: { kind: 'complete', ...(node.id === 'prep' && { outputs: { id } }) } }
  })
  const { plan } = ok(await world.app.ask(root, (runs) => runs.preview(world.version)))
  ok(await world.app.ask(root, (runs) => runs.grant(grantOf({ plan, keys: plan.permissions.map(({ key }) => key) }))))
  const tor = gateOfBoard(servicesOf(world))
  const ask = async (caller: RecognizedCaller, operation: string, input: object) => {
    const answer = (await tor.answer({ operation: `workflows.${operation}`, caller, input })) as {
      value?: { runId: string }
    }
    expect(answer, operation).toHaveProperty('value.runId')
    return answer.value!.runId
  }
  const first = await ask(callers[0][1], 'start', { ...world.version, values: { 'start.id': 'release-1' } })
  await vi.waitFor(() => expect(statusOf(world, first)).toBe('waiting'))
  decisions.answer('yes')
  await vi.advanceTimersByTimeAsync(TICKS)
  await vi.waitFor(() => expect(statusOf(world, first)).toBe('completed'))
  expect(ran).toEqual(['prep', 'danach'])
  const pointsOf = (runId: string) => world.runs().find((run) => run.runId === runId)!.checkpoints
  return { world, decisions, ran, ask, first, pointsOf }
}
type Approved = Awaited<ReturnType<typeof approvedOnce>>

const ways: [string, (given: Approved, caller: RecognizedCaller) => Promise<string>][] = [
  [
    'abzweigen, während die Kennung ermittelt wird, dann gescheitert und wiederholt',
    async ({ ask, first, pointsOf }, caller) => {
      const runId = await ask(caller, 'fork', { runId: first, sequence: 1 })
      const at = () => ({ runId, sequence: pointsOf(runId).length })
      const step = () => ({ ...at(), invocationId: pointsOf(runId).at(-1)!.state.pending[0]!.invocationId })
      await ask(caller, 'reconcile', { ...step(), outcome: 'failed' })
      await ask(caller, 'retry', step())
      return runId
    }
  ],
  [
    'neu starten',
    ({ ask, first, pointsOf }, caller) => ask(caller, 'restart', { runId: first, sequence: pointsOf(first).length })
  ],
  [
    'neuer Start mit der alten Kennung',
    ({ ask, world }, caller) => ask(caller, 'start', { ...world.version, values: { 'start.id': 'release-1' } })
  ]
]

it.each(ways.flatMap(([way, go]) => callers.map(([name, caller]) => ({ way, name, go, caller }))))(
  '$way: $name wartet auf eine neue Antwort, der Schritt dahinter läuft nicht noch einmal',
  async ({ go, caller }) => {
    const given = await approvedOnce()
    const { world, decisions, ran, pointsOf } = given
    const again = await go(given, caller)
    await vi.waitFor(() => expect(statusOf(world, again)).toBe('waiting'))
    await vi.advanceTimersByTimeAsync(TICKS)
    expect(statusOf(world, again)).toBe('waiting')
    // `prep` lief noch einmal und fand dieselbe Kennung, der freigegebene Schritt nicht.
    expect(ran).toEqual(['prep', 'danach', 'prep'])
    decisions.correct('yes')
    await vi.advanceTimersByTimeAsync(TICKS)
    await vi.waitFor(() => expect(statusOf(world, again)).toBe('completed'))
    expect(ran).toEqual(['prep', 'danach', 'prep', 'danach'])
    const used = pointsOf(again).flatMap(({ usedAnswer }) => (usedAnswer ? [usedAnswer.eventId] : []))
    expect(used).toEqual([decisions.current().events.at(-1)?.eventId])
  }
)
