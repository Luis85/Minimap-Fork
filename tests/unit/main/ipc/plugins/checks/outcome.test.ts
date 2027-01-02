/** Was ein Lauf eines Checks ergab (checks/06): Skripte aus Gruppen in Gruppen, der Ordner des Branches, nichts Fremdes. */
import { expect, it, vi } from 'vitest'
import { checkOutcome } from '@src/main/ipc/plugins/checks/outcome'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'

const here = absolutePath('/a')
const there = absolutePath('/b')

interface Given {
  exitCode?: number
  steps?: Record<string, number>
  calledBy?: string
  id?: string
}
/** Der Bericht eines beendeten Laufs, wie `workflows.show-run` ihn nennt. */
function report(run: string, { exitCode, steps = {}, calledBy, id = `checks:${run}` }: Given) {
  const names = Object.keys(steps)
  const values = Object.fromEntries(names.map((name) => [`step-${name}.exitCode`, steps[name]]))
  const summary = {
    ...{ runId: run, workflow: { id, name: run.toUpperCase(), version: 'v' }, status: 'completed' },
    ...{ startedAt: 1, endedAt: 9, durationMs: 8, waitedMs: 0, sequence: 2, ...(calledBy && { calledBy }) }
  }
  return {
    run: summary,
    steps: names.map((name, index) => ({
      ...{ invocationId: index + 1, nodeId: `step-${name}`, state: 'completed', startedAt: 1, durationMs: 4 }
    })),
    more: false,
    values: exitCode === undefined ? values : { 'script.exitCode': exitCode, 'script.output': `${run} fertig` },
    shortened: run === 'format' ? ['script.output'] : []
  }
}
type Report = ReturnType<typeof report>

function setup(folders: Record<string, Report[]>) {
  const ask = vi.fn(async (folder: AbsolutePath, operation: string, input: { run?: string }) => {
    const runs = folders[folder] ?? []
    if (operation === 'workflows.list-runs') return { value: { runs: runs.map(({ run }) => run), more: false } }
    const found = runs.find(({ run }) => run.runId === input.run)
    return found ? { value: found } : { reason: 'not-found' }
  })
  const asking = (folder: AbsolutePath) =>
    ((operation: { id: string }, input: object) => ask(folder, operation.id, input)) as never
  return checkOutcome(asking)
}

it('nennt jedes Skript einer verschachtelten Gruppe der Reihe nach mit seiner Ausgabe', async () => {
  const read = setup({
    [here]: [
      report('alles', { steps: { schnell: 3, weg: 0 } }),
      report('schnell', { steps: { lint: 0, format: 3 }, calledBy: 'alles' }),
      report('lint', { exitCode: 0, calledBy: 'schnell' }),
      report('format', { exitCode: 3, calledBy: 'schnell' })
    ]
  })
  expect(await read({ environment: here, run: 'alles' })).toEqual({
    value: {
      here: true,
      parts: [
        { title: 'LINT', state: 'passed', durationMs: 8, output: 'lint fertig' },
        { title: 'FORMAT', state: 'failed', durationMs: 8, output: 'format fertig', cut: true },
        // Sein Lauf steht nicht mehr in der Liste; der Schritt der Gruppe genügt.
        { title: 'weg', state: 'passed', durationMs: 4 }
      ]
    }
  })
})

it('sucht auch im Ordner des Branches und zeigt keinen Lauf, der zu keinem Check gehört', async () => {
  const read = setup({ [there]: [report('lint', { exitCode: 0 }), report('fremd', { exitCode: 0, id: 'bauen' })] })
  expect(await read({ environment: here, checkout: there, run: 'lint' })).toMatchObject({
    value: { here: false, parts: [{ title: 'LINT', state: 'passed' }] }
  })
  expect(await read({ environment: here, run: 'lint' })).toEqual({ reason: 'missing' })
  expect(await read({ environment: here, checkout: there, run: 'fremd' })).toEqual({ reason: 'missing' })
})
