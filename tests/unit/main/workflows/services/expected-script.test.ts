/** Ein Skriptschritt, der den Inhalt seines Skripts nennt (checks/04): Verglichen wird direkt vor dem Start. */
import { expect, it } from 'vitest'
import type { SetupShell } from '@src/main/ports/setup-shell'
import { createServiceExecutor } from '@src/main/workflows'
import type { WorkflowExecution } from '@src/main/workflows/executor'
import { absolutePath } from '@src/shared/brands'
import { startWorkflow } from '@src/shared/workflows/engine'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { memoryFiles } from '@tests/fakes/memory-files'

const box = { x: 0, y: 0, width: 40, height: 40 }
const text = 'process.exit(0)'

/** `edit` läuft, wenn die Shell vor dem Start fragt, also so spät wie möglich. */
async function launch(
  sha256: (hash: string) => string | undefined,
  edit?: string,
  stillAllowed?: () => Promise<boolean>
) {
  const contents = { 'run.mjs': text }
  const files = memoryFiles(contents)
  let current = text
  const read = files.readText
  files.readText = async (...args) => {
    const result = await read(...args)
    return 'text' in result ? { ...result, text: current } : result
  }
  const commands: string[] = []
  const shell: SetupShell = {
    async run(command, options) {
      if (edit !== undefined) current = edit
      if (options.canLaunch && !(await options.canLaunch())) return { reason: 'cancelled' }
      commands.push(command)
      return { exitCode: 0 }
    }
  }
  const expected = sha256(files.hash.sha256OfText(text))
  const node: WorkflowNode = {
    ...{ ...box, id: 'job', kind: 'service' },
    settings: {
      action: { kind: 'script', target: 'run.mjs', ...(expected && { sha256: expected }) },
      completion: 'command',
      rights: 'full'
    }
  }
  const nodes: WorkflowNode[] = [{ ...box, id: 's', kind: 'start' }, node, { ...box, id: 'e', kind: 'end' }]
  const flows = [
    { id: '1', sourceId: 's', targetId: 'job' },
    { id: '2', sourceId: 'job', targetId: 'e' }
  ]
  const definition = { id: 'w', name: 'W', version: '1', lanes: [], nodes, flows }
  const begun = startWorkflow(definition, 'run')
  if ('reason' in begun) throw new Error(begun.reason)
  const [command] = begun.commands
  const issued = [command!.invocationId]
  const point = { ...{ sequence: 1, at: 0, issued, state: begun.state }, kind: 'start' as const }
  const execution: WorkflowExecution = {
    ...{ environment: absolutePath('/projekt'), node, command: command!, secrets: new Map() },
    ...{ run: { definition, runId: 'run', checkpoints: [point] }, ...(stillAllowed && { stillAllowed }) }
  }
  const { value } = await createServiceExecutor({ files, shell }).execute(execution)
  return { kind: value.kind, commands }
}

it('mit dem erwarteten Inhalt oder ohne Angabe läuft es', async () => {
  const ran = { kind: 'complete', commands: ['node ./run.mjs'] }
  expect(await launch((hash) => hash)).toEqual(ran)
  expect(await launch(() => undefined, 'geändert')).toEqual(ran)
})

it('ein anderer Inhalt beginnt nicht, auch wenn er sich erst direkt vor dem Start ändert', async () => {
  const never = { kind: 'fail', commands: [] }
  expect(await launch(() => 'a'.repeat(64))).toEqual(never)
  expect(await launch((hash) => hash, 'geändert')).toEqual(never)
  expect(
    await launch(
      (hash) => hash,
      'geändert',
      async () => true
    )
  ).toEqual(never)
})

it('ohne Rechte bleibt es abgelehnt, nicht gescheitert', async () => {
  let asked = 0
  // Erst beim Start fehlen sie; davor fragt der Schritt schon einmal.
  expect(
    await launch(
      (hash) => hash,
      undefined,
      async () => ++asked < 2
    )
  ).toEqual({ kind: 'reject', commands: [] })
})
