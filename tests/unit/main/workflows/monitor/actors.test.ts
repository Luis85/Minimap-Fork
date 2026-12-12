import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAppData } from '@src/main/adapters/app-data'
import { createRunMonitor, createInteractiveExecutor, createServiceExecutor } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'

let directory = ''
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'actors-'))
})
afterEach(() => rmSync(directory, { recursive: true, force: true }))
const box = { x: 0, y: 0, width: 40, height: 40 }
function build(id: string, task: WorkflowNode): WorkflowDefinition {
  return {
    id,
    name: id,
    version: 'v1',
    lanes: [],
    nodes: [{ ...box, id: 'start', kind: 'start' }, task, { ...box, id: 'end', kind: 'end' }],
    flows: [
      { id: 'in', sourceId: 'start', targetId: task.id },
      { id: 'out', sourceId: task.id, targetId: 'end' }
    ]
  }
}
function ok<T extends object>(result: T): Exclude<T, { reason: string }>
function ok(result: object) {
  if ('reason' in result) throw new Error(String(result.reason))
  return result
}
function setup(pin = 'child.published.bpmn') {
  const child = build('child', { ...box, id: 'review', kind: 'human', settings: { completion: 'confirmation' } })
  const parent = build('parent', {
    ...box,
    id: 'call',
    kind: 'call',
    calledWorkflowId: 'child',
    calledVersion: 'v1',
    settings: { calledFile: pin }
  })
  const interactive = createInteractiveExecutor({ send: async () => ({ reason: 'fail' }) })
  const service = createServiceExecutor({
    files: memoryFiles({}),
    shell: { run: async () => ({ reason: 'failed' }) },
    workflow: async (input) => (input.callChild ? input.callChild(input) : { kind: 'reject' })
  })
  const monitor = createRunMonitor({
    data: createAppData((name) => join(directory, name)),
    environment: absolutePath('/a'),
    library: {
      version: async ({ id }) => ({
        file: id + '.published.bpmn',
        definition: id === 'child' ? child : parent,
        revision: 'one',
        metadata: { targetNamespace: 'test' }
      })
    },
    authority: () => ({ allowed: true, level: 'full', connected: true }),
    executors: [interactive, service],
    changed: () => {}
  })
  const all = () => ok(monitor.list()).items.map((item) => item.run)
  function last(runId: string) {
    const point = all()
      .find((r) => r.runId === runId)
      ?.checkpoints.at(-1)
    if (!point) throw new Error('Fehlender Prüfpunkt')
    return point
  }
  async function start(id: string) {
    const { plan } = ok(await monitor.preview({ id, version: 'v1' }))
    return ok(await monitor.start({ plan, keys: plan.permissions.map((p) => p.key), values: {} })).runId
  }
  async function answer(runId: string) {
    await vi.waitFor(() => expect(last(runId).state.status).toBe('waiting'), { timeout: 5000 })
    const point = last(runId)
    const pending = point.state.pending[0]
    if (!pending?.questionId) throw new Error('Fehlende Frage')
    const { questionId, invocationId } = pending
    const answer = JSON.stringify({ questionId, choice: 'accept', evidence: 'Prüfung', values: {} })
    ok(monitor.control({ kind: 'answer', runId, sequence: point.sequence, questionId, invocationId, answer }))
    await vi.waitFor(() => expect(last(runId).state.status).toBe('completed'), { timeout: 5000 })
  }
  return { start, last, answer, all }
}
it('schließt den Aufruf erst nach der ausdrücklichen Abnahme im angehefteten Teilprozess ab', async () => {
  const { start, answer, last, all } = setup()
  await answer(await start('child'))
  const parent = await start('parent')
  await vi.waitFor(() => expect(all()).toHaveLength(3), { timeout: 5000 })
  const child = all().find((r) => r.source?.runId === parent)
  if (!child) throw new Error('Fehlender Aufruf')
  expect(last(parent).state.status).toBe('running')
  await answer(child.runId)
  await vi.waitFor(() => expect(last(parent).state.status).toBe('completed'), { timeout: 5000 })
}, 15000)
it('vererbt die Freigabe des Elternlaufs nicht an den Teilprozess', async () => {
  const { start, last, all } = setup()
  const id = await start('parent')
  await vi.waitFor(() => expect(last(id).state.status).toBe('rejected'), { timeout: 5000 })
  expect(all()).toHaveLength(1)
})
it('verweigert den Wechsel der angehefteten Fassung trotz bestehender Freigabe', async () => {
  const { start, answer, last, all } = setup('other.published.bpmn')
  await answer(await start('child'))
  const id = await start('parent')
  await vi.waitFor(() => expect(last(id).state.status).toBe('rejected'), { timeout: 5000 })
  expect(all()).toHaveLength(2)
}, 10000)
