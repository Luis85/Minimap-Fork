/**
 * Abzweigen hinter einer erteilten Freigabe (E319, workflow-board/91), durch das Tor je Art von Aufrufer: Nur der Mensch am
 * Fenster darf es. Sonst liefe der freigegebene Schritt über Abzweigen, „gescheitert“ und Wiederholen beliebig oft.
 */
import { expect, it, vi } from 'vitest'
import type { RecognizedCaller } from '@src/main/agent-api'
import { codex, ownAgent, owner } from '@tests/support/agent-api-example'
import { gateOfBoard } from '@tests/support/window-operations'
import { root } from '../workflow/runs/runs-harness'
import { approving, servicesOf, statusOf, stored } from './workflow-steering.testutil'

const agents: [string, RecognizedCaller][] = [
  ['ein Minimap-Agent', { ...ownAgent, environment: root }],
  ['ein fremder Client', { ...codex, environment: root }]
]
const human = { ...owner, environment: root } as unknown as RecognizedCaller

/** Der Mensch gab frei, danach lief der Dienst. `answered`: der Prüfpunkt mit der Antwort. */
async function approved() {
  const { world, input } = await approving()
  const gate = gateOfBoard(servicesOf(world))
  const ask = async (caller: RecognizedCaller, operation: string, given: object) =>
    (await gate.answer({ operation, caller, input: given })) as { reason?: string; value?: { runId: string } }
  const { invocationId } = world.last()!.state.pending[0]!
  await ask(human, 'workflows.answer', { ...input, invocationId, questionId: 'frage', answer: 'ja' })
  await vi.waitFor(() => expect(statusOf(world, input.runId)).toBe('completed'))
  const points = world.runs().find(({ runId }) => runId === input.runId)!.checkpoints
  const answered = points.findIndex(({ kind }) => kind === 'answer') + 1
  const fork = (caller: RecognizedCaller, sequence: number, runId = input.runId) =>
    ask(caller, 'workflows.fork', { runId, sequence })
  return { world, fork, waiting: input.sequence, answered, last: points.length }
}

it.each(agents)('%s zweigt davor ab, danach nicht mehr, und nichts läuft noch einmal', async (_name, caller) => {
  const { world, fork, waiting, answered, last } = await approved()
  const [before, ran] = [stored(world), world.execute.mock.calls.length]
  expect(answered).toBeGreaterThan(waiting)
  for (let sequence = answered; sequence <= last; sequence++)
    expect(await fork(caller, sequence), `Prüfpunkt ${sequence}`).toMatchObject({ reason: 'denied' })
  expect(stored(world)).toBe(before)
  expect(world.execute).toHaveBeenCalledTimes(ran)
  expect(await fork(caller, last + 1)).toMatchObject({ reason: 'missing' })
  expect(await fork(caller, waiting)).toHaveProperty('value.runId')
})

it.each(agents)('%s zweigt auch von dem Lauf nicht ab, den der Mensch dahinter abzweigte', async (_name, caller) => {
  const { world, fork, answered } = await approved()
  const { value } = await fork(human, answered)
  await vi.waitFor(() => expect(statusOf(world, value!.runId)).toBeDefined())
  expect(await fork(caller, 1, value!.runId)).toMatchObject({ reason: 'denied' })
  expect(await fork(human, 1, value!.runId)).toHaveProperty('value.runId')
})
