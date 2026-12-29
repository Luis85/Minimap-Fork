/**
 * Versuch zu ADR 0068 (checks/12): Die Laufzeit nimmt Definitionen, die in keiner Datei stehen, wenn die Bibliothek sie
 * nennt. Ein Skript, das durchfällt, endet normal, und eine Gruppe entscheidet danach über den nächsten Aufruf.
 */
import { expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createRunMonitor, createServiceExecutor } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeSetupShell } from '@tests/fakes/setup-shell'
import { freeTickets } from '@tests/fakes/ticket-claims'
import { emptyListing } from '@tests/fakes/workflow-library'
import { startGranted } from '@tests/support/granted-runs'

const box = { x: 0, y: 0, width: 40, height: 40 }
const outputs = [{ name: 'exitCode', type: 'number', required: true }]
const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16)
const node = (id: string, kind: 'start' | 'end' | 'exclusive'): WorkflowNode => ({ ...box, id, kind })

/** Die Fassung folgt aus Definition und Skript: Ändert sich eines, ist es eine andere, und die Freigabe gilt nicht. */
function check(name: string, script: string): WorkflowDefinition & { version: string } {
  const action = { kind: 'script', target: `${name}.mjs`, exitCode: 'output' }
  const run: WorkflowNode = {
    ...{ ...box, id: 'run', kind: 'service' },
    settings: { action, outputs, completion: 'result', rights: 'full', isolation: 'workspace' }
  }
  const flows = [
    { id: '1', sourceId: 'start', targetId: 'run' },
    { id: '2', sourceId: 'run', targetId: 'end' }
  ]
  const nodes = [node('start', 'start'), run, node('end', 'end')]
  return { id: `check:${name}`, name, version: hash(script), lanes: [], nodes, flows }
}
function group(first: ReturnType<typeof check>, second: ReturnType<typeof check>) {
  const call = (id: string, { id: calledWorkflowId, version: calledVersion }: ReturnType<typeof check>) =>
    ({
      ...{ ...box, id, kind: 'call', calledWorkflowId, calledVersion },
      settings: { calledFile: calledWorkflowId, outputs, completion: 'result' }
    }) as WorkflowNode
  const nodes = [
    node('start', 'start'),
    call('a', first),
    node('weg', 'exclusive'),
    call('b', second),
    node('end', 'end')
  ]
  const flows = [
    { id: '1', sourceId: 'start', targetId: 'a' },
    { id: '2', sourceId: 'a', targetId: 'weg' },
    { id: '3', sourceId: 'weg', targetId: 'b', condition: 'a.exitCode == 0' },
    { id: '4', sourceId: 'weg', targetId: 'end' },
    { id: '5', sourceId: 'b', targetId: 'end' }
  ]
  const version = hash(first.version + second.version)
  return { id: 'check:gruppe', name: 'Gruppe', version, lanes: [], nodes, flows }
}

async function runGroup(lintExit: number) {
  const [lint, tests] = [check('lint', 'eins'), check('tests', 'zwei')]
  const contributed = new Map([lint, tests, group(lint, tests)].map((one) => [one.id, one]))
  const shell = fakeSetupShell({ 'node ./lint.mjs': { run: { exitCode: lintExit } } })
  const files = memoryFiles({ 'lint.mjs': 'eins', 'tests.mjs': 'zwei' })
  const monitor = createRunMonitor({
    data: jsonWorkflows(memoryAppData().appData),
    environment: absolutePath('/projekt'),
    library: {
      list: emptyListing,
      version: async ({ id, version }) => {
        const definition = contributed.get(id)
        if (definition?.version !== version) return { entry: id, reason: 'binding' }
        return { file: id, definition, revision: version, metadata: { targetNamespace: 'checks' } }
      }
    },
    authority: () => ({ allowed: true, level: 'full', connected: true }),
    claimTicket: freeTickets,
    executors: [
      createServiceExecutor({
        files,
        shell,
        workflow: async (input) => (input.callChild ? input.callChild(input) : { kind: 'reject' })
      })
    ],
    changed: vi.fn()
  })
  const whole = contributed.get('check:gruppe')!
  const read = await monitor.preview({ id: whole.id, version: whole.version })
  if ('reason' in read) throw new Error(read.reason)
  const keysOf = ({ permissions }: typeof read.plan) => permissions.map(({ key }) => key)
  const calls = (read.calls ?? []).map(({ plan }) => ({ plan, keys: keysOf(plan) }))
  const started = await startGranted(monitor, { plan: read.plan, keys: keysOf(read.plan), calls, values: {} })
  if ('reason' in started) throw new Error(started.reason)
  const items = () => {
    const listed = monitor.list()
    if ('reason' in listed) throw new Error(listed.reason)
    return listed.items.map(({ run }) => run)
  }
  const last = () =>
    items()
      .find(({ definition }) => definition.id === whole.id)
      ?.checkpoints.at(-1)?.state
  await vi.waitFor(() => expect(last()?.status).toBe('completed'), { timeout: 5000 })
  const ran = shell.calls.map(({ command }) => command).filter((command) => !command.includes('--version'))
  return { ran, values: last()?.values, runs: items().map(({ definition }) => definition.id), monitor, whole }
}

it('findet, startet und verkettet Workflows, die nur die Bibliothek nennt', async () => {
  const { ran, values, runs } = await runGroup(0)
  expect(ran).toEqual(['node ./lint.mjs', 'node ./tests.mjs'])
  expect(values).toMatchObject({ 'a.exitCode': 0, 'b.exitCode': 0 })
  expect(runs.toSorted()).toEqual(['check:gruppe', 'check:lint', 'check:tests'])
})

it('ein durchgefallener Check beendet die Gruppe vor dem nächsten', async () => {
  const { ran, values } = await runGroup(1)
  expect(ran).toEqual(['node ./lint.mjs'])
  expect(values).toMatchObject({ 'a.exitCode': 1 })
  expect(values).not.toHaveProperty('b.exitCode')
})

it('eine andere Fassung findet die Laufzeit nicht, auch mit der Freigabe der alten', async () => {
  const { monitor, whole } = await runGroup(0)
  expect(await monitor.preview({ id: whole.id, version: 'andere' })).toHaveProperty('reason')
})
