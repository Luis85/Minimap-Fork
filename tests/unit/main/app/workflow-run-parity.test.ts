/**
 * Ein Handler, zwei Wege (workflow-board/88): Fenster und CLI bekommen für jede lesende Operation der Workflow-Läufe
 * dieselbe Antwort, ein Aufrufer unter „Sehen“ einen Grund, und keine startet einen Lauf oder erteilt ein Recht.
 */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { fileRunArchive } from '@src/main/adapters/run-archive'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import { createWorkflowLibrary } from '@src/main/workflows'
import type { GrantLevel } from '@src/shared/agent-api/access'
import * as reading from '@src/shared/agent-api/operations/read-the-workflow-runs'
import { targets } from '@src/shared/provider-settings'
import type { WorkflowRun } from '@src/shared/workflows/journal'
import { activateGranted } from '@tests/support/granted-runs'
import { boardFaces } from '@tests/support/board-faces'
import { gateOfBoard } from '@tests/support/window-operations'
import { readStream } from '@tests/support/stream-reader'
import { checkedWorld } from '../workflow/runs/checked-world.testutil'
import { ok, root, runsWorld, service, workflow } from '../workflow/runs/runs-harness'

const everyHour = { kind: 'schedule', minutes: 60, missed: 'latest', limit: 1 }
const definition = workflow([service('eins')], everyHour)
const agents = () => [{ ...targets.background, unattended: true as const }]
const RUN = expect.objectContaining({ run: expect.objectContaining({ runId: expect.any(String) }) })

/** Ein Projekt mit einem beendeten Lauf und einem eingeschalteten Zeitplan. */
async function world() {
  const made = await runsWorld(definition)
  await made.begin()
  await vi.waitFor(() => expect(made.last()?.state.status).toBe('completed'))
  const { plan } = ok(await made.app.ask(root, (runs) => runs.preview(made.version)))
  const input = { plan, keys: plan.permissions.map(({ key }) => key), values: {} }
  ok(await made.app.ask(root, (runs) => activateGranted({ grant: runs.grant, triggers: runs }, input)))
  const services = made.app.services as unknown as EnvironmentServices
  return { ...made, services, faces: (level?: GrantLevel) => boardFaces(services, level, root) }
}

const VERSION = { id: 'bauen', version: 'v1', file: 'Bauen.v1.bpmn' }
/** Je Operation eine Eingabe und etwas, das nur eine wirkliche Antwort enthält. */
const CASES: [string, object, object][] = [
  ['workflows.watch-runs', {}, { runs: [RUN], background: [] }],
  ['workflows.watch-runs', { run: 'fehlt' }, { runs: [], background: [] }],
  ['workflows.watch-triggers', {}, { actor: expect.any(String), entries: [{ id: 'bauen', status: 'active' }] }],
  ['workflows.watch-stack', {}, { works: [], haltedTickets: [] }],
  ['workflows.list-runs', {}, { runs: [{ workflow: { id: 'bauen' }, status: 'completed' }], more: false }],
  ['workflows.list-runs', { workflow: 'anderer' }, { runs: [], more: false }],
  ['workflows.list-triggers', {}, { entries: [{ id: 'bauen', status: 'active' }] }],
  ['workflows.startable-agents', {}, { agents: [] }],
  ['workflows.effect-plan', VERSION, { plan: { id: 'bauen', permissions: [{ right: 'command' }] }, calls: [] }],
  ['workflows.run-basis', { runId: 'fehlt', head: 'a'.repeat(40) }, { basis: null }]
]

it('jede Operation des Anwendungsfalls ist hier genannt, liest nur und verlangt „Sehen“', () => {
  const all = Object.values(reading)
  // `show-run` braucht die Kennung eines Laufs und hat unten einen eigenen Fall.
  const named = [...CASES.map(([operation]) => operation), 'workflows.show-run']
  expect([...new Set(named)].toSorted()).toEqual(all.map(({ id }) => id).toSorted())
  for (const { id, access, effect } of all) expect([access, effect], id).toEqual(['see', 'read'])
})

describe.each(CASES)('%s %#', (operation, given, answer) => {
  it('Fenster und CLI bekommen dieselbe Antwort; Journal, Freigaben und Aktivierungen bleiben, wie sie sind', async () => {
    const made = await world()
    const input = 'file' in given ? made.version : given
    const stored = () => JSON.stringify([made.runs(), made.workflows.policy.read(), made.workflows.triggers.read()])
    const before = stored()
    const { window, cli } = await made.faces('see')
    const shown = await window(operation, input)
    expect(shown).toMatchObject(answer)
    expect(await cli(operation, input)).toEqual(JSON.parse(JSON.stringify(shown)))
    expect(stored()).toBe(before)
    expect(made.execute).toHaveBeenCalledOnce()
  })

  it('unter „Sehen“ kommt ein Grund, kein Wert; das Fenster braucht keine Stufe', async () => {
    const made = await world()
    const input = 'file' in given ? made.version : given
    for (const level of [undefined, 'view'] as const) {
      const { cli, window } = await made.faces(level)
      expect(await cli(operation, input)).toEqual({ reason: 'access-pending' })
      expect(await window(operation, input)).not.toHaveProperty('reason')
    }
  })
})

it('ein Lauf nennt Schritte, Ausgaben und Dauer, für Fenster und CLI gleich', async () => {
  const made = await world()
  const { window, cli } = await made.faces('see')
  const run = made.last()!.state.runId
  const shown = await window('workflows.show-run', { run })
  expect(shown).toMatchObject({
    run: { runId: run, status: 'completed', workflow: { id: 'bauen', version: 'v1' }, durationMs: expect.any(Number) },
    steps: [{ nodeId: 'eins', state: 'completed', endedAt: expect.any(Number) }],
    more: false
  })
  expect(await cli('workflows.show-run', { run })).toEqual(JSON.parse(JSON.stringify(shown)))
  for (const ask of [window, cli]) {
    expect(await ask('workflows.show-run', { run: 'fehlt' })).toEqual({ reason: 'not-found' })
    expect(await ask('workflows.list-runs', { after: 'fehlt' })).toEqual({ reason: 'not-found' })
  }
  const pending = await (await made.faces('view')).cli('workflows.show-run', { run })
  expect(pending).toEqual({ reason: 'access-pending' })
})

it('nach dem Journal folgen die abgelegten Läufe, Seite für Seite, und jeder lässt sich ansehen (checks/07)', async () => {
  const made = await world()
  const folder = await mkdtemp(join(tmpdir(), 'minimap-abgelegt-'))
  onTestFinished(() => rm(folder, { recursive: true, force: true, maxRetries: 3 }))
  const archive = fileRunArchive({ folder, log: { error: vi.fn() } })
  made.workflows.archive = archive
  const [first] = made.runs()
  const at = Date.now() - 24 * 60 * 60 * 1000
  const old = (runId: string, end: number, id = 'bauen') => {
    const text = JSON.stringify(first).replaceAll(first!.runId, runId).replaceAll('"bauen"', JSON.stringify(id))
    const run = JSON.parse(text) as WorkflowRun
    return { at: end, runs: [{ ...run, checkpoints: run.checkpoints.map((point) => ({ ...point, at: end })) }] }
  }
  archive.add(root, [old('alt-1', at), old('alt-2', at + 1), old('fremd', at + 2, 'anderer')])
  const { window, cli } = await made.faces('see')
  const page = async (input: object) => {
    const shown = await window('workflows.list-runs', input)
    expect(await cli('workflows.list-runs', input)).toEqual(JSON.parse(JSON.stringify(shown)))
    const { runs, more } = shown as { runs: { runId: string }[]; more: boolean }
    return [runs.map(({ runId }) => runId), more]
  }
  const run = first!.runId
  expect(await page({})).toEqual([[run, 'fremd', 'alt-2', 'alt-1'], false])
  expect(await page({ limit: 1 })).toEqual([[run], true])
  expect(await page({ limit: 2, after: run })).toEqual([['fremd', 'alt-2'], true])
  expect(await page({ limit: 2, after: 'alt-2' })).toEqual([['alt-1'], false])
  expect(await page({ workflow: 'bauen', limit: 2 })).toEqual([[run, 'alt-2'], true])
  expect(await window('workflows.show-run', { run: 'alt-1' })).toMatchObject({ run: { runId: 'alt-1' } })
  expect(await window('workflows.watch-runs', { run: 'alt-1' })).toMatchObject({ runs: [{ run: { runId: 'alt-1' } }] })
})

it('der Wirkungsplan sagt je aufgerufenem Workflow, ob seine Fassung freigegeben ist, und erteilt nichts', async () => {
  const made = await world()
  const caller = { ...definition, id: 'rufer', name: 'Rufer' }
  const called = {
    ...{ ...service('eins'), kind: 'call' as const, calledWorkflowId: 'bauen', calledVersion: 'v1' },
    settings: { calledFile: made.version.file, outputs: [] }
  }
  const library = createWorkflowLibrary(made.files, root)
  const draft = ok(
    await library.create({
      file: 'Rufer.bpmn',
      definition: { ...caller, nodes: caller.nodes.map((node) => (node.id === 'eins' ? called : node)) }
    })
  )
  const { file } = ok(await library.publish({ file: draft.file, revision: draft.revision, version: 'v1' }))
  const { cli } = await made.faces('see')
  const input = { id: 'rufer', version: 'v1', file }
  const granted = async () => {
    const plan = (await cli('workflows.effect-plan', input)) as { calls: { granted: boolean }[] }
    return plan.calls.map((one) => one.granted)
  }
  const register = JSON.stringify(made.workflows.policy.read())
  expect(await granted()).toEqual([true])
  expect(JSON.stringify(made.workflows.policy.read())).toBe(register)
  await made.app.ask(root, (runs) => runs.revoke(made.version.file))
  const revoked = JSON.stringify(made.workflows.policy.read())
  expect(await granted()).toEqual([false])
  expect(JSON.stringify(made.workflows.policy.read())).toBe(revoked)
})

it('ein Grund steht in den Worten des Katalogs', async () => {
  const { cli, window } = await (await world()).faces('see')
  for (const ask of [cli, window])
    expect(await ask('workflows.effect-plan', { ...VERSION, version: 'v9' })).toEqual({ reason: 'changed' })
})

it('die Anbieter, mit denen ein Auftrag starten kann, kommen aus dem Dienst der Umgebung', async () => {
  const made = await runsWorld(definition, {}, () => ({
    workflowActors: { executors: [], authority: () => undefined, agents } as never
  }))
  const { window, cli } = await boardFaces(made.app.services as unknown as EnvironmentServices, 'see', root)
  expect(await window('workflows.startable-agents', {})).toEqual({ agents: agents() })
  expect(await cli('workflows.startable-agents', {})).toEqual({ agents: agents() })
})

it('die Belegbasis eines geprüften Laufs ist für Fenster und CLI dieselbe', async () => {
  const made = await checkedWorld()
  await made.begin()
  const { runId } = ok(await made.app.ask(root, (runs) => runs.repeat(made.check)))
  const { window, cli } = await boardFaces(made.app.services as unknown as EnvironmentServices, 'see', root)
  const shown = await window('workflows.run-basis', { runId, head: 'b'.repeat(40) })
  expect(shown).toMatchObject({ basis: { original: { commit: made.check.head }, current: { commit: 'b'.repeat(40) } } })
  expect(await cli('workflows.run-basis', { runId, head: 'b'.repeat(40) })).toEqual(shown)
})

describe('als Strom', () => {
  const caller = { kind: 'external', clientId: 'skript', environment: root } as never
  const follow = (services: EnvironmentServices, operation: string, input: object = {}) =>
    readStream((signal) => gateOfBoard(services).subscribe({ operation, caller, input, signal }))

  it('der Start eines Laufs erscheint im Strom ohne erneutes Lesen, und nur er', async () => {
    const made = await world()
    const stream = await follow(made.services, 'workflows.watch-runs')
    expect(await stream.next()).toMatchObject({ snapshot: { runs: [RUN] } })
    const runId = await made.begin()
    const change = (await stream.next()) as {
      change: { runs: { changed: { run: { runId: string } }[]; order: string[] } }
    }
    expect(change.change.runs.changed.map(({ run }) => run.runId)).toEqual([runId])
    expect(change.change.runs.order).toEqual([runId, made.runs()[0]?.runId])
    await stream.stop()
  })

  it('das Ausschalten eines Auslösers erscheint im Strom der Auslöser', async () => {
    const made = await world()
    const stream = await follow(made.services, 'workflows.watch-triggers')
    expect(await stream.next()).toMatchObject({ snapshot: { entries: [{ status: 'active' }] } })
    ok(await made.app.ask(root, (runs) => runs.deactivate(made.version.file)))
    expect(await stream.next()).toMatchObject({ change: { entries: [] } })
    await stream.stop()
  })

  it('schließt die Umgebung, enden alle drei Ströme mit einem Grund', async () => {
    const made = await world()
    const streams = await Promise.all(
      ['runs', 'triggers', 'stack'].map((part) => follow(made.services, `workflows.watch-${part}`))
    )
    for (const stream of streams) await stream.next()
    made.closeEnvironment()
    for (const stream of streams) expect(await stream.next()).toEqual({ reason: 'environment-not-open' })
  })
})
