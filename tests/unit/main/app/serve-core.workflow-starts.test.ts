/**
 * Einen Workflow starten, gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/90): Was die CLI in einem Ordner tut,
 * ändert im gemeinsamen Profil nur, was zu ihm gehört.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createLedger } from '@src/main/workflows/policy/ledger'
import { absolutePath } from '@src/shared/brands'
import { done } from '@tests/support/autopilot-world'
import { workflowProject } from '@tests/support/workflow-project'
import { run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

/** Ein Ordner mit einem Workflow, der denselben Namen in beiden trägt. */
async function withWorkflow() {
  const folder = project()
  const made = await workflowProject('Eins')
  for (const [path, text] of Object.entries(made.files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  return { folder, version: { id: made.id, version: '1', file: made.published } }
}
const profile = () => jsonWorkflows(createAppData((file) => join(run.folder, file)))
const runsIn = (folder: string) => {
  const read = profile().runs.read()
  if ('reason' in read) throw new Error(read.reason)
  return (read.value?.runs ?? []).filter(({ environment }) => environment === folder).map((one) => one.run.runId)
}

it('Starten, Proben, Wiederholen, Ausschalten und Nachholen wirken nur im Ordner des Tokens, ohne ein Fenster', async () => {
  const [here, there] = [await withWorkflow(), await withWorkflow()]
  const { ask } = await serveFolders([here.folder, there.folder], { level: 'control' })
  const say = (folder: string, verb: string, input: object) => ask(folder, ['workflows', verb, JSON.stringify(input)])
  // Erteilt nur für den ersten Ordner; am Fenster täte es der Mensch.
  const plan = (await say(here.folder, 'effect-plan', here.version)).result['plan'] as {
    permissions: { key: string }[]
  }
  const keys = plan.permissions.map(({ key }) => key)
  done(createLedger(profile(), absolutePath(here.folder)).grant(here.version.file, keys))

  expect(await say(there.folder, 'start', there.version)).toMatchObject({ ok: false, reason: 'denied' })
  const begun = await say(here.folder, 'start', here.version)
  expect(begun).toMatchObject({ ok: true, result: { runId: expect.any(String) } })
  expect(runsIn(here.folder)).toEqual([begun.result['runId']])
  expect(runsIn(there.folder)).toEqual([])

  const step = { nodeId: 'step', runId: 'probe', confirmed: true }
  const check = { path: '.scratch/a/issues/01-a.md', hash: 'h', index: 0, head: 'a'.repeat(40), id: here.version.id }
  for (const [{ folder, version }, reason] of [
    [here, 'changed'],
    [there, 'denied']
  ] as const) {
    expect(await say(folder, 'test-service', { ...version, ...step })).toMatchObject({ reason: 'denied' })
    expect(await say(folder, 'repeat', { ...check, version: '1' })).toMatchObject({ reason })
    expect(await say(folder, 'deactivate', { file: version.file })).toMatchObject({ ok: true })
    expect(await say(folder, 'catch-up', { file: version.file, next: 1, decision: 'latest' })).toMatchObject({
      reason: 'conflict'
    })
  }
  expect([...runsIn(here.folder), ...runsIn(there.folder)]).toHaveLength(1)
  expect(started.order).not.toContain('fenster.start')
}, 30_000)
