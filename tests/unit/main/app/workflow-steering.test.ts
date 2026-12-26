/**
 * Einen Workflow-Lauf steuern (workflow-board/91): je Art eine Operation, über Fenster und CLI dieselbe Antwort, nur mit
 * „Steuern“. Lässt der Lauf etwas nicht zu, steht ein Grund da, und das Laufjournal ist, wie es war.
 */
import { describe, expect, it, vi } from 'vitest'
import type { RecognizedCaller } from '@src/main/agent-api'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { traitsOf } from '@src/shared/agent-api/define-operation'
import * as steering from '@src/shared/agent-api/operations/steer-a-workflow-run'
import type { RunReason } from '@src/shared/contract/workflow-runs'
import { workflowRuns } from '@src/shared/contract/workflow-runs'
import { runReasonOf, runRefusal } from '@src/shared/workflows/run-refusal'
import { fakePage } from '@tests/fakes/connection'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { boardFaces } from '@tests/support/board-faces'
import { routeHarness } from '@tests/support/route-harness'
import { readStream } from '@tests/support/stream-reader'
import { gateOfBoard, windowOperations } from '@tests/support/window-operations'
import { routeWorkflowRuns } from '@src/main/ipc/routes/workflow-runs'
import { root } from '../workflow/runs/runs-harness'
import * as state from './workflow-steering.testutil'
import { servicesOf, statusOf, stored, type Standing } from './workflow-steering.testutil'

/** Je Art ein Lauf, bei dem sie greift, und der Zustand danach; `neu`: Es entsteht ein neuer Lauf. */
const CASES: Record<string, { setup: () => Promise<Standing>; after: string; neu?: true }> = {
  'workflows.pause': { setup: () => state.working(), after: 'paused' },
  'workflows.resume': { setup: state.paused, after: 'completed' },
  'workflows.stop': { setup: () => state.working(), after: 'stopped' },
  'workflows.cancel': { setup: () => state.working(), after: 'cancelled' },
  'workflows.restart': { setup: () => state.finished(), after: 'completed', neu: true },
  'workflows.fork': { setup: () => state.finished(), after: 'completed', neu: true },
  'workflows.compensate': { setup: state.cancelled, after: 'cancelled' },
  'workflows.answer': { setup: () => state.asking(), after: 'completed' },
  'workflows.retry': { setup: state.failed, after: 'completed' },
  'workflows.reconcile': { setup: state.unclear, after: 'completed' },
  'workflows.intercept': { setup: state.held, after: 'completed' }
}

it('jede Operation ist hier genannt, schreibt, verlangt „Steuern“, und ihre Gründe sind Gründe der Läufe', () => {
  const all = Object.values(steering)
  expect(all.map(({ id }) => id)).toEqual(Object.keys(CASES))
  for (const operation of all) {
    expect([operation.access, operation.effect], operation.id).toEqual(['control', 'write'])
    expect(traitsOf(operation).humanOnly, operation.id).toBe(operation.id === 'workflows.answer')
    for (const reason of Object.keys(operation.reasons))
      expect(runRefusal(operation, runReasonOf(reason)), `${operation.id} ${reason}`).toBe(reason)
  }
})

/** Das Fenster über seine Route und den einen Eintrag `control`. */
function route({ world }: Standing) {
  const environment = { path: root, name: 'Projekt' }
  const registry = { environmentOf: () => environment }
  const { call } = routeHarness((router) => routeWorkflowRuns(router, windowOperations(servicesOf(world), registry)))
  return (operation: string, input: object) =>
    call(workflowRuns.control, { ...input, kind: operation.slice('workflows.'.length) } as never, fakePage(1))
}

/** Freigaben gibt nur der Mensch (E317): Diese Operation ruft allein das Fenster. */
const FOR_ALL = Object.entries(CASES).filter(([operation]) => operation !== 'workflows.answer')

describe.each(FOR_ALL)('%s', (operation, { setup, after, neu }) => {
  /** Der Lauf aus der Antwort steht danach so da, wie die Art es sagt. */
  async function steered({ world, input }: Standing, value: unknown) {
    expect(value).toEqual({ runId: neu ? expect.any(String) : input.runId })
    const { runId } = value as { runId: string }
    expect(runId !== input.runId).toBe(neu === true)
    expect(world.runs()).toHaveLength(neu ? 2 : 1)
    await vi.waitFor(() => expect(statusOf(world, runId)).toBe(after))
  }

  it('über die Route des Fensters und über die CLI dieselbe Antwort und dieselbe Wirkung', async () => {
    const shown = await setup()
    await steered(shown, await route(shown)(operation, shown.input))
    const said = await setup()
    const { cli } = await boardFaces(servicesOf(said.world), 'control', root)
    await steered(said, await cli(operation, said.input))
  })

  const callers: [string, RecognizedCaller][] = [
    ['ein Minimap-Agent', { ...ownAgent, environment: root }],
    ['ein fremder Client', { ...codex, environment: root }]
  ]
  it.each(callers)('%s mit „Steuern“ darf es, ohne Fenster', async (_name, caller) => {
    const standing = await setup()
    const { input, world } = standing
    const answer = await gateOfBoard(servicesOf(world)).answer({ operation, caller, input })
    await steered(standing, 'value' in answer ? answer.value : answer)
  })

  const levels: [GrantLevel | undefined][] = [[undefined], ['view'], ['see']]
  it.each(levels)('mit der Stufe %s kommt ein Grund, und nichts ändert sich', async (level) => {
    const { world, input } = await setup()
    const before = stored(world)
    const { cli } = await boardFaces(servicesOf(world), level, root)
    expect(await cli(operation, input)).toEqual({ reason: 'access-pending' })
    expect(stored(world)).toBe(before)
  })

  it('ist der Lauf weiter, unbekannt oder nicht zu schreiben, bleibt das Journal, wie es ist', async () => {
    const { world, input } = await setup()
    const before = stored(world)
    const { cli } = await boardFaces(servicesOf(world), 'control', root)
    // Abzweigen geht von jedem Prüfpunkt; einen, den es nicht gibt, kennt es nicht.
    const old = { ...input, sequence: input.sequence + 9 }
    expect(await cli(operation, old)).toEqual({ reason: operation === 'workflows.fork' ? 'missing' : 'conflict' })
    expect(await cli(operation, { ...input, runId: 'fehlt' })).toEqual({ reason: 'missing' })
    const change = vi.spyOn(world.workflows.runs, 'change')
    change.mockReturnValueOnce('unavailable')
    expect(await cli(operation, input)).toEqual({ reason: 'unavailable' })
    change.mockImplementationOnce(() => {
      throw new Error('mitten im Schreiben')
    })
    expect(await cli(operation, input)).toEqual({ reason: 'unavailable' })
    const read = vi.spyOn(world.workflows.runs, 'read').mockReturnValue({ reason: 'corrupt' })
    expect(await cli(operation, input)).toEqual({ reason: 'corrupt' })
    read.mockRestore()
    expect(stored(world)).toBe(before)
  })
})

describe('Freigaben gibt nur der Mensch (E317)', () => {
  const agents: [string, RecognizedCaller][] = [
    ['ein Minimap-Agent', { ...ownAgent, environment: root }],
    ['ein fremder Client', { ...codex, environment: root }]
  ]

  it('eine Frage des Laufs beantwortet das Fenster', async () => {
    const standing = await state.asking()
    const { world, input } = standing
    expect(await route(standing)('workflows.answer', input)).toEqual({ runId: input.runId })
    await vi.waitFor(() => expect(statusOf(world, input.runId)).toBe('completed'))
  })

  it.each(agents)('%s beantwortet sie nicht, und der Lauf wartet weiter', async (_name, caller) => {
    const { world, input } = await state.asking()
    const before = stored(world)
    const answer = await gateOfBoard(servicesOf(world)).answer({ operation: 'workflows.answer', caller, input })
    expect(answer).toMatchObject({ reason: 'human-only' })
    expect(stored(world)).toBe(before)
  })

  it('auch dort bleibt der Lauf, wie er ist, wenn er weiter, unbekannt oder nicht zu schreiben ist', async () => {
    const standing = await state.asking()
    const { world, input } = standing
    const before = stored(world)
    const answer = (more: object = {}) => route(standing)('workflows.answer', { ...input, ...more })
    expect(await answer({ sequence: input.sequence + 9 })).toEqual({ reason: 'conflict' })
    expect(await answer({ runId: 'fehlt' })).toEqual({ reason: 'missing' })
    const change = vi.spyOn(world.workflows.runs, 'change').mockReturnValueOnce('unavailable')
    expect(await answer()).toEqual({ reason: 'unavailable' })
    change.mockImplementationOnce(() => {
      throw new Error('mitten im Schreiben')
    })
    expect(await answer()).toEqual({ reason: 'unavailable' })
    const read = vi.spyOn(world.workflows.runs, 'read').mockReturnValue({ reason: 'corrupt' })
    expect(await answer()).toEqual({ reason: 'corrupt' })
    read.mockRestore()
    expect(stored(world)).toBe(before)
  })

  /** `caller` zweigt den wartenden Lauf ab; dort ist der Schritt ungeklärt. */
  async function forked(caller: RecognizedCaller, onError?: string) {
    const standing = await state.approving(onError)
    const { world, input } = standing
    const gate = gateOfBoard(servicesOf(world))
    const ask = (operation: string, given: object) => gate.answer({ operation, caller, input: given })
    const { value } = (await ask('workflows.fork', { runId: input.runId, sequence: input.sequence })) as {
      value: { runId: string }
    }
    const point = world
      .runs()
      .find((run) => run.runId === value.runId)!
      .checkpoints.at(-1)!
    expect(point.state.pending[0]!.status).toBe('unknown')
    const step = { ...value, sequence: point.sequence, invocationId: point.state.pending[0]!.invocationId }
    const settle = (outcome: string) => ask('workflows.reconcile', { ...step, outcome })
    return { standing, world, value, step, settle }
  }

  it.each(agents)('%s kommt auch durch Abzweigen und „erledigt“ nicht daran vorbei', async (_name, caller) => {
    const { standing, world, value, step, settle } = await forked(caller)
    const before = stored(world)
    expect(await settle('completed')).toMatchObject({ reason: 'denied' })
    // Auch dann nicht, wenn das Register der Rechte gerade nicht lesbar ist.
    const read = vi.spyOn(world.workflows.policy, 'read').mockReturnValue({ reason: 'corrupt' })
    expect(await settle('completed')).toMatchObject({ reason: 'denied' })
    read.mockRestore()
    expect(stored(world)).toBe(before)
    expect(await route(standing)('workflows.reconcile', { ...step, outcome: 'completed' })).toEqual(value)
    await vi.waitFor(() => expect(statusOf(world, value.runId)).toBe('completed'))
  })

  it.each(agents)('%s meldet ihn als gescheitert; der Lauf hält, statt weiterzugehen', async (_name, caller) => {
    const { world, value, settle } = await forked(caller)
    expect(await settle('failed')).toMatchObject({ value })
    expect(statusOf(world, value.runId)).toBe('failed')
    expect(world.execute).toHaveBeenCalledOnce()
  })

  it.each(agents)('%s kommt auch über den Fehlerweg des Schritts nicht weiter', async (_name, caller) => {
    const { world, settle } = await forked(caller, 'fehler')
    const before = stored(world)
    expect(await settle('failed')).toMatchObject({ reason: 'denied' })
    expect(stored(world)).toBe(before)
  })
})

describe('Ein unzulässiger Übergang', () => {
  const claim = (reason: 'held' | 'remote' | 'unknown') => () => ({ claimTicket: async () => ({ reason }) })
  const onTicket = { kind: 'ticket', path: '.scratch/a/issues/01-a.md' }
  const restarted = async () => {
    const standing = await state.finished()
    const faces = await boardFaces(servicesOf(standing.world), 'control', root)
    await faces.cli('workflows.restart', standing.input)
    await vi.waitFor(() => expect(standing.world.runs().at(-1)?.checkpoints.at(-1)?.state.status).toBe('completed'))
    return standing
  }
  const cases: [RunReason, string, () => Promise<Standing>, object?][] = [
    ['invalidTransition', 'workflows.resume', () => state.working()],
    ['invalidTransition', 'workflows.pause', () => state.finished()],
    ['invalidTransition', 'workflows.compensate', () => state.finished(), { targetId: 'zurueck' }],
    ['invalidTransition', 'workflows.intercept', () => state.finished()],
    ['unsafeRestart', 'workflows.restart', state.unclear],
    ['unsafeRestart', 'workflows.retry', state.asking],
    ['unsafeRestart', 'workflows.fork', state.held],
    ['effectPending', 'workflows.restart', () => state.working()],
    ['effectPending', 'workflows.compensate', () => state.working(), { targetId: 'zurueck' }],
    ['effectPending', 'workflows.reconcile', () => state.working(), { invocationId: 1, outcome: 'failed' }],
    ['duplicate', 'workflows.restart', restarted],
    ['stale', 'workflows.answer', () => state.asking(), { questionId: 'andere' }],
    ['stale', 'workflows.reconcile', () => state.asking(), { outcome: 'failed' }],
    ['sensitive', 'workflows.answer', () => state.askingWithSecret('sehr-geheim'), { answer: 'Es ist sehr-geheim' }],
    ['denied', 'workflows.answer', () => state.asking(), { questionId: '{"decision":true,"interactionId":"a"}' }],
    ['denied', 'workflows.intercept', state.held, { skip: 'andere' }],
    ['held', 'workflows.restart', () => state.finished(claim('held'), onTicket)],
    ['ticket-remote', 'workflows.restart', () => state.finished(claim('remote'), onTicket)],
    ['ticket-unknown', 'workflows.restart', () => state.finished(claim('unknown'), onTicket)]
  ]
  it.each(cases)('%s: %s', async (reason, operation, setup, more = {}) => {
    const standing = await setup()
    const { world, input } = standing
    const only = FIELDS[operation] ?? []
    const given = Object.fromEntries(
      Object.entries({ ...input, ...more }).filter(([key]) => ['runId', 'sequence', ...only].includes(key))
    )
    const before = stored(world)
    const { cli } = await boardFaces(servicesOf(world), 'control', root)
    const word = reason.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
    const forHuman = operation === 'workflows.answer'
    expect(await cli(operation, given)).toEqual({ reason: forHuman ? 'human-only' : word })
    // Das Fenster behält seine Worte.
    expect(await route(standing)(operation, given)).toEqual({ reason })
    expect(stored(world)).toBe(before)
  })
  const FIELDS: Record<string, string[]> = {
    'workflows.compensate': ['targetId'],
    'workflows.answer': ['invocationId', 'questionId', 'answer'],
    'workflows.retry': ['invocationId'],
    'workflows.reconcile': ['invocationId', 'outcome'],
    'workflows.intercept': ['skip']
  }
})

it('intercept nimmt kein authorize: Eine Zustimmung erteilt nur workflows.grant', async () => {
  const { world, input } = await state.held()
  const before = stored(world)
  const { cli } = await boardFaces(servicesOf(world), 'control', root)
  expect(await cli('workflows.intercept', { ...input, authorize: true })).toEqual({ reason: 'invalid-input' })
  expect(stored(world)).toBe(before)
})

it('Fenster und CLI steuern denselben Prüfpunkt zugleich: Eins wirkt, das andere bekommt conflict', async () => {
  const standing = await state.working()
  const { cli } = await boardFaces(servicesOf(standing.world), 'control', root)
  const answers = await Promise.all([
    route(standing)('workflows.pause', standing.input),
    cli('workflows.stop', standing.input)
  ])
  expect(answers).toEqual(expect.arrayContaining([{ runId: standing.input.runId }, { reason: 'conflict' }]))
  expect(standing.world.last()?.sequence).toBe(standing.input.sequence + 1)
})

it('das Steuern erscheint im Strom der Läufe ohne erneutes Lesen', async () => {
  const { world, input } = await state.working()
  const caller = { ...codex, environment: root }
  const gate = gateOfBoard(servicesOf(world))
  const operation = 'workflows.watch-runs'
  const stream = await readStream((signal) => gate.subscribe({ operation, caller, input: {}, signal }))
  await stream.next()
  await gate.answer({ operation: 'workflows.stop', caller, input })
  expect(await stream.next()).toMatchObject({ change: { runs: { changed: [{ run: { runId: input.runId } }] } } })
  await stream.stop()
})

it('in einer Umgebung, die nicht offen ist, endet ein Lauf mit „Stoppen“ auch dann, wenn ein Geheimnis hinterlegt ist und erst entschlüsselt werden muss', async () => {
  const { world, input } = await state.askingWithSecret('geheimes-wort')
  world.closeEnvironment()
  const { cli } = await boardFaces(servicesOf(world), 'control', root)
  const { runId, sequence } = input
  expect(await cli('workflows.stop', { runId, sequence })).toEqual({ runId })
})

it('in einer Umgebung, die nicht offen ist, geht nur, was anhält; alles andere beginnt nichts', async () => {
  for (const [operation, { setup }] of FOR_ALL) {
    const { world, input } = await setup()
    world.closeEnvironment()
    const before = stored(world)
    const { cli } = await boardFaces(servicesOf(world), 'control', root)
    const answer = await cli(operation, input)
    if (['workflows.pause', 'workflows.stop', 'workflows.cancel'].includes(operation))
      expect(answer, operation).toEqual({ runId: input.runId })
    else {
      expect(answer, operation).toEqual({ reason: 'environment-not-open' })
      expect(stored(world)).toBe(before)
    }
  }
})
