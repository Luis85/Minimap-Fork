/**
 * Einen Workflow-Lauf steuern, gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/91): Die CLI steuert den Lauf
 * ihres Ordners; den des anderen gibt es für sie nicht, auch wenn beide im selben Profil stehen.
 */
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createWorkflowRuns } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { done } from '@tests/support/autopilot-world'
import { service, workflow } from '../workflow/runs/runs-harness'
import { run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const journal = (folder: string) =>
  createWorkflowRuns(jsonWorkflows(createAppData((file) => join(run.folder, file))), absolutePath(folder))
const last = (folder: string, runId: string) => {
  const point = done(journal(folder).get(runId)).run.checkpoints.at(-1)!
  return { sequence: point.sequence, status: point.state.status, invocationId: point.state.pending[0]?.invocationId }
}

it('jede Art wirkt auf den Lauf des eigenen Ordners und kennt den fremden nicht, ohne ein Fenster', async () => {
  const definition = { ...workflow([service('eins')]), version: 'v1' }
  const folders = ['eins', 'zwei'].map((name) => ({ folder: project(), runId: `lauf-${name}` }))
  // Beide Läufe unterbrach das Ende der App: Ihr Schritt ist ungewiss, sobald der Kern sie wieder liest.
  for (const { folder, runId } of folders) done(journal(folder).start(definition, runId, { values: {} }))
  const { ask } = await serveFolders(
    folders.map(({ folder }) => folder),
    { level: 'control' }
  )
  for (const [index, { folder, runId }] of folders.entries()) {
    const other = folders[1 - index]!
    const untouched = last(other.folder, other.runId)
    const say = (kind: string, input: object) => ask(folder, ['workflows', kind, JSON.stringify(input)])
    const step = { invocationId: untouched.invocationId ?? 1 }
    for (const [kind, more] of [
      ...['pause', 'resume', 'stop', 'cancel', 'restart', 'fork', 'intercept'].map((one) => [one, {}] as const),
      ...[['compensate', { targetId: 'eins' }] as const, ['retry', step] as const],
      ...[['reconcile', { ...step, outcome: 'failed' }] as const]
    ])
      expect(await say(kind, { runId: other.runId, sequence: untouched.sequence, ...more }), kind).toMatchObject({
        reason: 'missing'
      })
    // Freigaben gibt nur der Mensch am Fenster (E317), gleich in welchem Ordner.
    const approval = { runId, sequence: 1, ...step, questionId: 'q', answer: 'a' }
    expect(await say('answer', approval)).toMatchObject({ reason: 'human-only' })
    expect(last(other.folder, other.runId)).toEqual(untouched)

    // Seit dem ersten Aufruf ist die Umgebung offen, und der Lauf steht mit seinem ungewissen Schritt da.
    const { sequence } = last(folder, runId)
    expect(await say('pause', { runId, sequence })).toMatchObject({ ok: true, result: { runId } })
    expect(last(folder, runId)).toMatchObject({ sequence: sequence + 1, status: 'paused' })
    expect(await say('cancel', { runId, sequence })).toMatchObject({ reason: 'conflict' })
    expect(await say('cancel', { runId, sequence: sequence + 1 })).toMatchObject({ ok: true, result: { runId } })
    expect(last(folder, runId).status).toBe('cancelled')
    expect(last(other.folder, other.runId)).toEqual(untouched)
  }
  expect(started.order).not.toContain('fenster.start')
}, 30_000)
