/**
 * Die Workflow-Läufe lesen, gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/88): Jede Operation antwortet mit
 * dem, was zum eigenen Ordner gehört, auch wenn beide im selben Profil stehen.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createWorkflowRuns } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { done } from '@tests/support/autopilot-world'
import { workflowProject } from '@tests/support/workflow-project'
import { service, workflow } from '../workflow/runs/runs-harness'
import { run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders, type CliAnswer } from './serve-core.board.testutil'

useComposeFolder()

/** Ein Ordner mit einem Workflow und einem Lauf `lauf-<name>`; das Journal liegt im gemeinsamen Profil. */
async function withRun(name: string) {
  const folder = project()
  const workflows = await workflowProject(name)
  for (const [path, text] of Object.entries(workflows.files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  const profile = jsonWorkflows(createAppData((file) => join(run.folder, file)))
  const definition = { ...workflow([service('eins')]), version: 'v1' }
  done(createWorkflowRuns(profile, absolutePath(folder)).start(definition, `lauf-${name}`, { values: {} }))
  return { folder, ...workflows }
}
const snapshotOf = (answer: CliAnswer) => (answer.result as { snapshot: Record<string, unknown> }).snapshot

it('jede Antwort gehört zum Ordner des Tokens, ohne ein Fenster', async () => {
  const projects = [await withRun('Eins'), await withRun('Zwei')]
  const { ask, follow } = await serveFolders(
    projects.map(({ folder }) => folder),
    { level: 'see' }
  )
  for (const [at, { folder, name, id, published }] of projects.entries()) {
    const other = projects[1 - at]!
    const first = async (verb: string, input: object = {}) => {
      const stream = follow(folder, ['workflows', verb, JSON.stringify(input)])
      const answer = await stream.next(1)
      await stream.stop()
      return snapshotOf(answer)
    }
    const listed = (await first('watch-runs')) as { runs: { run: { runId: string } }[] }
    expect(listed.runs.map(({ run: { runId } }) => runId)).toEqual([`lauf-${name}`])
    // Der Lauf des anderen Ordners ist hier keiner.
    expect(await first('watch-runs', { run: `lauf-${other.name}` })).toEqual({ runs: [], background: [] })
    expect(await first('watch-triggers')).toMatchObject({ entries: [] })
    expect(await first('watch-stack')).toEqual({ works: [], haltedTickets: [] })

    const said = (verb: string, input: object = {}) => ask(folder, ['workflows', verb, JSON.stringify(input)])
    expect(await said('startable-agents')).toMatchObject({ ok: true, result: { agents: expect.any(Array) } })
    expect(await said('effect-plan', { id, version: '1', file: published })).toMatchObject({
      ok: true,
      result: { plan: { id, file: published }, calls: [] }
    })
    const foreign = { id: other.id, version: '1', file: other.published }
    expect(await said('effect-plan', foreign)).toMatchObject({ ok: false, reason: 'changed' })
    const head = 'a'.repeat(40)
    expect(await said('run-basis', { runId: `lauf-${other.name}`, head })).toMatchObject({ result: { basis: null } })
  }
  expect(started.order).not.toContain('fenster.start')
}, 30_000)
