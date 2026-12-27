// Welche Antwort einer Entscheidung ein Lauf genutzt hat, steht im Laufjournal, bevor der Schritt dahinter läuft: Von
// mehreren Läufen nutzt sie genau einer (E322, workflow-board/94). Ablauf: start → gate → next → end, die ID kommt aus dem
// Startwert. Die Wege abzweigen, neu starten und neuer Start je Aufrufer prüft tests/unit/main/app/workflow-release-once.test.ts.
import { describe, expect, it, vi } from 'vitest'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import type { WorkflowProfile } from '@src/main/ports/workflow-profile'
import {
  createRunMonitor,
  createServiceExecutor,
  createWorkflowRuns,
  type WorkflowExecution,
  type WorkflowExecutor
} from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeSetupShell } from '@tests/fakes/setup-shell'
import { freeTickets } from '@tests/fakes/ticket-claims'
import { createFakeDecisions } from '@tests/fakes/workflow-decisions'
import { emptyListing } from '@tests/fakes/workflow-library'
import { startGranted } from '@tests/support/granted-runs'

const environment = absolutePath('/projekt')
const box = { x: 1, y: 1, width: 20, height: 30 }
const human = (id: string, settings: Record<string, unknown>): WorkflowNode => ({ ...box, id, kind: 'human', settings })
const wait = { kind: 'decision', interactionId: '{{start.id}}', approve: ['yes'] }
const gate = human('gate', { completion: 'result', wait })
const next = human('next', { completion: 'confirmation' })

function chain(id: string, steps: WorkflowNode[]): WorkflowDefinition {
  const nodes: WorkflowNode[] = [{ ...box, id: 'start', kind: 'start' }, ...steps, { ...box, id: 'end', kind: 'end' }]
  const flows = nodes.slice(1).map((node, at) => ({ id: `f${at}`, sourceId: nodes[at]!.id, targetId: node.id }))
  const settings = { startFields: [{ name: 'id', type: 'string' }] }
  return { id, version: '1', name: id, lanes: [], nodes, flows, settings }
}

function ok<T extends object>(result: T): Exclude<T, { reason: string }>
function ok(result: object) {
  if ('reason' in result) throw new Error(String(result.reason))
  return result
}

function setup(definitions: WorkflowDefinition[] = [chain('def', [gate, next])]) {
  const { appData } = memoryAppData()
  const data = jsonWorkflows(appData)
  const decisions = createFakeDecisions(environment)
  /** Je Ausführung des Schritts hinter der Freigabe der Lauf, und was dann schon im Journal stand. */
  const ran: { runId: string; used: string[] }[] = []
  /** Ob die Umgebung den Workflows gerade etwas erlaubt. */
  const trust = { allowed: true }
  let clock = 1000
  const tick = () => (clock += 1000)
  const usedBy = (runId: string) =>
    runs()
      .find((run) => run.runId === runId)!
      .checkpoints.flatMap(({ usedAnswer }) => (usedAnswer ? [usedAnswer.eventId] : []))
  const actor: WorkflowExecutor = {
    available: ({ kind }) => kind === 'human',
    execute: async ({ run }: WorkflowExecution) => {
      ran.push({ runId: run.runId, used: usedBy(run.runId) })
      return { value: { kind: 'complete' } }
    }
  }
  const service = createServiceExecutor({
    files: memoryFiles({}),
    shell: fakeSetupShell(),
    workflow: async (input) => (input.callChild ? input.callChild(input) : { kind: 'reject' })
  })
  /** Jeder Aufruf steht für einen Start der App oder ein zweites Fenster auf denselben Daten. */
  const open = (profile: WorkflowProfile = data) =>
    createRunMonitor({
      claimTicket: freeTickets,
      data: profile,
      environment,
      library: {
        list: emptyListing,
        version: async ({ id }) => {
          const definition = definitions.find((one) => one.id === id)!
          return { file: id, definition, revision: 'eins', metadata: { targetNamespace: 'test' } }
        }
      },
      executors: [actor, service],
      authority: () => ({ allowed: trust.allowed, level: 'full', connected: true }),
      changed: vi.fn(),
      triggers: { now: () => clock, read: async () => undefined },
      decisions: () => decisions.port
    })
  const monitor = open()
  const journal = createWorkflowRuns(data, environment, { now: () => clock })
  const runs = () => ok(journal.list()).runs
  const last = (runId: string) =>
    runs()
      .find((run) => run.runId === runId)
      ?.checkpoints.at(-1)
  const status = (runId: string) => last(runId)?.state.status
  const step = (runId: string) => last(runId)?.state.pending.find(({ nodeId }) => nodeId === 'gate')
  async function start(id = definitions[0]!.id) {
    const { plan, calls } = ok(await monitor.preview({ id, version: '1' }))
    const keysOf = (one: typeof plan) => one.permissions.map(({ key }) => key)
    const granted = calls.map((item) => ({ plan: item.plan, keys: keysOf(item.plan) }))
    const values = { 'start.id': 'release-1' }
    const { runId } = ok(await startGranted(monitor, { plan, keys: keysOf(plan), calls: granted, values }))
    return runId
  }
  const waits = async (runId: string) => {
    await vi.waitFor(() => expect(step(runId)?.status).toBe('waiting'))
    tick()
  }
  const completed = (runId: string) => vi.waitFor(() => expect(status(runId)).toBe('completed'))
  /** Mehrere Takte, jeder zu seiner Zeit. */
  async function ticks(from = monitor) {
    for (let i = 0; i < 3; i++) {
      tick()
      await from.tick()
    }
  }
  /** Die Antwort steht im Journal, die Fortsetzung lief nie: ein Absturz direkt nach dem Schreiben. */
  function crashAfterAnswer(
    runId: string,
    usedAnswer?: { interactionId: string; eventId: string },
    text: 'released' | 'refused' = 'released'
  ) {
    const { revision, invocationId, questionId = '' } = step(runId)!
    const answer = { kind: 'answer', runId, revision, invocationId, questionId, answer: text } as const
    ok(journal.apply({ ...answer, ...(usedAnswer && { usedAnswer }) }, last(runId)!.sequence))
  }
  /** Die Freigabe, wie sie vor workflow-board/94 im Journal stand: ohne die genutzte Antwort. */
  function passUnnamed(runId: string) {
    crashAfterAnswer(runId)
    const { revision, invocationId } = step(runId)!
    ok(journal.apply({ kind: 'complete', runId, revision, invocationId }, last(runId)!.sequence))
  }
  return {
    ...{ data, decisions, ran, trust, monitor, open, journal, runs, last, status, step, usedBy },
    ...{ start, waits, completed, ticks, crashAfterAnswer, passUnnamed }
  }
}

describe('Eine Freigabe gilt nur für einen Lauf', () => {
  it('von zwei wartenden Läufen nutzt eine Antwort genau einer, auch über zwei Fenster zugleich', async () => {
    const { monitor, open, decisions, ran, start, waits, ticks, runs, status, step } = setup()
    const both = [await start(), await start()]
    for (const runId of both) await waits(runId)
    const second = open()
    decisions.answer('yes')
    await Promise.all([monitor.tick(), second.tick()])
    await ticks()
    await ticks(second)
    expect(ran).toHaveLength(1)
    const winner = ran[0]!.runId
    const other = both.find((runId) => runId !== winner)!
    expect(status(winner)).toBe('completed')
    expect(step(other)).toMatchObject({ status: 'waiting', questionId: expect.stringContaining('"spent":"e1"') })
    expect(runs().flatMap(({ checkpoints }) => checkpoints.filter(({ usedAnswer }) => usedAnswer))).toHaveLength(1)
    // Eine neue Antwort gibt den anderen frei.
    decisions.correct('yes')
    await ticks()
    expect(ran.map(({ runId }) => runId)).toEqual([winner, other])
    expect(status(other)).toBe('completed')
  })

  it.each([
    ['die Fortsetzung verweigert wird', 'denied'],
    ['der Lauf vor der Fortsetzung stoppt', 'stop']
  ])('eine Ablehnung nutzt keine Antwort, auch wenn %s: Die Korrektur gibt den nächsten Lauf frei', async (_, how) => {
    const { monitor, decisions, ran, trust, runs, start, waits, last, step, ticks, completed } = setup()
    const first = await start()
    await waits(first)
    if (how === 'denied') trust.allowed = false
    decisions.answer('no')
    await monitor.tick()
    if (how === 'stop') ok(await monitor.control({ kind: 'stop', runId: first, sequence: last(first)!.sequence }))
    await vi.waitFor(() => expect(last(first)?.kind).toBe(how === 'stop' ? 'stop' : 'blocked'))
    const kinds = runs()[0]!.checkpoints.map(({ kind }) => kind)
    expect(kinds).toContain('answer')
    expect(kinds).not.toContain('reject')
    trust.allowed = true
    decisions.correct('yes')
    const second = await start()
    await waits(second)
    expect(step(second)?.questionId).not.toContain('spent')
    await ticks()
    await completed(second)
    expect(ran.map(({ runId }) => runId)).toEqual([second])
  })

  it('das Journal nimmt dieselbe Antwort von einem zweiten Lauf nicht an, auch wenn beide sie zugleich lasen', async () => {
    const { journal, start, waits, step, last } = setup()
    const both = [await start(), await start()]
    for (const runId of both) await waits(runId)
    const results = both.map((runId) => {
      const { revision, invocationId, questionId = '' } = step(runId)!
      const answer = { kind: 'answer', runId, revision, invocationId, questionId, answer: 'released' } as const
      const usedAnswer = { interactionId: 'release-1', eventId: 'e1' }
      return journal.apply({ ...answer, usedAnswer }, last(runId)!.sequence)
    })
    expect(results[0]).toHaveProperty('run')
    expect(results[1]).toEqual({ reason: 'conflict' })
    expect(step(both[1]!)?.status).toBe('waiting')
  })

  it('die genutzte Antwort steht im Journal, bevor der Schritt dahinter läuft', async () => {
    const { decisions, ran, start, waits, ticks } = setup()
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    await ticks()
    expect(ran).toEqual([{ runId, used: ['e1'] }])
  })

  it('derselbe Lauf behält seine Antwort nach einem Neustart vor dem Schritt dahinter, ein anderer bekommt sie nicht', async () => {
    const { open, decisions, ran, start, waits, step, crashAfterAnswer, completed, ticks, usedBy } = setup()
    const [mine, other] = [await start(), await start()]
    for (const runId of [mine, other]) await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(mine, { interactionId: 'release-1', eventId: 'e1' })
    const restarted = open()
    expect(step(mine)?.status).toBe('unknown')
    await ticks(restarted)
    await completed(mine)
    expect(ran.map(({ runId }) => runId)).toEqual([mine])
    expect(new Set(usedBy(mine))).toEqual(new Set(['e1']))
    expect(step(other)?.status).toBe('waiting')
  })

  it('ein aufgerufener Lauf und sein Aufrufer sind zwei Läufe: Jeder braucht seine eigene Antwort', async () => {
    const call: WorkflowNode = {
      ...{ ...box, id: 'aufruf', kind: 'call', calledWorkflowId: 'kind', calledVersion: '1' },
      settings: {
        calledFile: 'kind',
        completion: 'result',
        // Der Aufrufer reicht seine Kennung weiter.
        inputs: [{ name: 'id', type: 'string', binding: 'start.id' }]
      }
    }
    const child = chain('kind', [gate, next])
    const { decisions, ran, runs, start, waits, ticks, step } = setup([chain('eltern', [gate, call]), child])
    const parent = await start()
    await waits(parent)
    decisions.answer('yes')
    await ticks()
    const called = () => runs().find((run) => run.definition.id === 'kind')?.runId ?? ''
    await waits(called())
    await ticks()
    expect(step(called())?.status).toBe('waiting')
    expect(ran).toEqual([])
    decisions.correct('yes')
    await ticks()
    await vi.waitFor(() => expect(ran.map(({ runId }) => runId)).toEqual([called()]))
  })

  it('ist das Journal nicht zu lesen, gibt nichts frei', async () => {
    const { open, data, decisions, ran, start, waits, step } = setup()
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    // Schon eine Ablage, die nur das Lesen verweigert, genügt.
    let broken = false
    const reading = () => (broken ? ({ reason: 'corrupt' } as const) : data.runs.read())
    const port = decisions.port
    decisions.port = {
      async verdict(...args) {
        broken = true
        return port.verdict(...args)
      }
    }
    await open({ ...data, runs: { ...data.runs, read: reading } }).tick()
    expect(broken).toBe(true)
    expect(step(runId)?.status).toBe('waiting')
    expect(ran).toEqual([])
  })
})

describe('Journale von vor workflow-board/94 nennen die genutzte Antwort nicht', () => {
  /** Zwei Läufe warteten schon; der erste nutzte die Antwort, das alte Journal sagt nicht welche. */
  async function old() {
    const world = setup()
    const [first, second] = [await world.start(), await world.start()]
    for (const runId of [first, second]) await world.waits(runId)
    world.decisions.answer('yes')
    world.passUnnamed(first)
    return { ...world, first, second }
  }

  it('unklar heißt genutzt: Der wartende Lauf fragt neu und geht mit der nächsten Antwort weiter', async () => {
    const { decisions, ran, second, status, step, ticks } = await old()
    await ticks()
    expect(step(second)).toMatchObject({ status: 'waiting', questionId: expect.stringContaining('"spent":"e1"') })
    expect(ran).toEqual([])
    decisions.correct('yes')
    await ticks()
    expect(status(second)).toBe('completed')
    expect(ran.map(({ runId }) => runId)).toEqual([second])
  })

  it('auch ein neuer Lauf nimmt sie nicht, aber die nächste', async () => {
    const { decisions, ran, second, start, waits, ticks, step, completed } = await old()
    const third = await start()
    await waits(third)
    expect(step(third)?.questionId).toContain('"spent":"e1"')
    await ticks()
    expect(ran).toEqual([])
    decisions.correct('yes')
    await ticks()
    // Der ältere wartende Lauf ist zuerst dran, die übernächste gilt dem dritten.
    expect(step(third)?.status).toBe('waiting')
    decisions.correct('yes')
    await ticks()
    await completed(third)
    expect(ran.map(({ runId }) => runId)).toEqual([second, third])
  })

  it('eine Antwort, die den Schritt belegt nicht freigab, bleibt für einen anderen Lauf offen', async () => {
    const { decisions, monitor, start, waits, step, ticks, completed } = setup()
    const first = await start()
    await waits(first)
    decisions.answer('no')
    await monitor.tick()
    await vi.waitFor(() => expect(step(first)?.status).toBe('rejected'))
    const second = await start()
    await waits(second)
    decisions.correct('yes')
    await ticks()
    await completed(second)
  })

  it.each([
    ['die Fortsetzung verweigert war', 'blocked'],
    ['sie ungewiss blieb und dann als gescheitert gemeldet wurde', 'unknown']
  ])('auch wenn %s, bleibt die Antwort für einen anderen Lauf offen', async (_, how) => {
    const { decisions, journal, start, waits, step, last, crashAfterAnswer, ticks, completed } = setup()
    const first = await start()
    await waits(first)
    crashAfterAnswer(first, undefined, 'refused')
    const { revision, invocationId } = step(first)!
    const address = { runId: first, revision, invocationId }
    const sequence = () => last(first)!.sequence
    if (how === 'blocked') ok(journal.hold(first, sequence(), invocationId, 'denied'))
    else {
      ok(journal.apply({ ...address, kind: 'unknown' }, sequence()))
      ok(journal.apply({ ...address, kind: 'reconcile', outcome: 'failed' }, sequence()))
    }
    decisions.answer('yes')
    const second = await start()
    await waits(second)
    expect(step(second)?.questionId).not.toContain('spent')
    await ticks()
    await completed(second)
  })

  it('stürzte die App nach der Antwort ab, behält der Lauf sie, wenn kein anderer sie genutzt haben kann', async () => {
    const { open, decisions, start, waits, crashAfterAnswer, completed, ticks, usedBy } = setup()
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(runId)
    await ticks(open())
    await completed(runId)
    expect(usedBy(runId)).toEqual(['e1'])
  })
})
