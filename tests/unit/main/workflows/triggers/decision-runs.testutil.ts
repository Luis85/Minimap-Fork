/**
 * Läufe, die auf eine benannte Entscheidung warten: start → gate → next → end, die ID kommt aus dem Startwert. Echter Monitor
 * und echtes Laufjournal im Speicher, mit den Griffen für Absturz und ältere Journale (workflow-board/94, E322).
 */
import { expect, vi } from 'vitest'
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
export const box = { x: 1, y: 1, width: 20, height: 30 }
export const human = (id: string, settings: Record<string, unknown>): WorkflowNode => ({
  ...box,
  id,
  kind: 'human',
  settings
})
export const wait = { kind: 'decision', interactionId: '{{start.id}}', approve: ['yes'] }
export const gate = human('gate', { completion: 'result', wait })
export const next = human('next', { completion: 'confirmation' })

export function chain(id: string, steps: WorkflowNode[]): WorkflowDefinition {
  const nodes: WorkflowNode[] = [{ ...box, id: 'start', kind: 'start' }, ...steps, { ...box, id: 'end', kind: 'end' }]
  const flows = nodes.slice(1).map((node, at) => ({ id: `f${at}`, sourceId: nodes[at]!.id, targetId: node.id }))
  const settings = { startFields: [{ name: 'id', type: 'string' }] }
  return { id, version: '1', name: id, lanes: [], nodes, flows, settings }
}

export function ok<T extends object>(result: T): Exclude<T, { reason: string }>
export function ok(result: object) {
  if ('reason' in result) throw new Error(String(result.reason))
  return result
}

/** `timed`: Der Port weiß, wann eine Antwort gespeichert wurde. */
export function setup(definitions: WorkflowDefinition[] = [chain('def', [gate, next])], timed = false) {
  const { appData } = memoryAppData()
  const data = jsonWorkflows(appData)
  /** Je Ausführung des Schritts hinter der Freigabe der Lauf, und was dann schon im Journal stand. */
  const ran: { runId: string; used: string[] }[] = []
  /** Ob die Umgebung den Workflows gerade etwas erlaubt. */
  const trust = { allowed: true }
  let clock = 1000
  const tick = () => (clock += 1000)
  const decisions = createFakeDecisions(environment, 'release-1', timed ? () => clock : undefined)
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
    ...{ data, decisions, ran, trust, monitor, open, journal, tick, runs, last, status, step, usedBy },
    ...{ start, waits, completed, ticks, crashAfterAnswer, passUnnamed }
  }
}
