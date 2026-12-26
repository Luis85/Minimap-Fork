/**
 * Ein Handler, zwei Wege (workflow-board/88): Fenster und CLI bekommen für jede lesende Operation der Workflow-Läufe
 * dieselbe Antwort, ein Aufrufer unter „Sehen“ einen Grund, und keine startet einen Lauf oder erteilt ein Recht.
 */
import { describe, expect, it, vi } from 'vitest'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import { createBoard } from '@src/main/workflow'
import { createWorkflowLibrary } from '@src/main/workflows'
import type { BoardState } from '@src/main/workflow/board'
import type { GrantLevel } from '@src/shared/agent-api/access'
import * as reading from '@src/shared/agent-api/operations/read-the-workflow-runs'
import { targets } from '@src/shared/provider-settings'
import { readCheckPlan } from '@src/shared/workflow/check-plan'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { activateGranted } from '@tests/support/granted-runs'
import { boardFaces } from '@tests/support/board-faces'
import { gateOfBoard } from '@tests/support/window-operations'
import { readStream } from '@tests/support/stream-reader'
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
  ['workflows.startable-agents', {}, { agents: [] }],
  ['workflows.effect-plan', VERSION, { plan: { id: 'bauen', permissions: [{ right: 'command' }] }, calls: [] }],
  ['workflows.run-basis', { runId: 'fehlt', head: 'a'.repeat(40) }, { basis: null }]
]

it('jede Operation des Anwendungsfalls ist hier genannt, liest nur und verlangt „Sehen“', () => {
  const all = Object.values(reading)
  expect([...new Set(CASES.map(([operation]) => operation))].toSorted()).toEqual(all.map(({ id }) => id).toSorted())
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
  const path = '.scratch/a/issues/01-a.md'
  const text =
    '---\nstage: verify\n---\n\n# 01: A\n\n**Type:** task\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [x] Baut\n  - Prüfung: standard · Bau · workflow:bauen@v1\n'
  const head = 'a'.repeat(40)
  // Eine Regel ohne Auftrag; der Schritt dahinter gibt der Fassung ein Recht, das jemand erteilen kann.
  const box = { x: 0, y: 0, width: 40, height: 30 }
  const rule: WorkflowDefinition = {
    ...{ id: 'bauen', name: 'Bauen', lanes: [] },
    settings: { startFields: [{ name: 'go', type: 'boolean', default: true }] },
    nodes: [
      { ...box, id: 'start', kind: 'start' },
      { ...box, id: 'wahl', kind: 'exclusive' },
      { ...box, id: 'ende', kind: 'end' },
      { ...box, id: 'mensch', kind: 'human', settings: { completion: 'confirmation' } }
    ],
    flows: [
      { id: 'eins', sourceId: 'start', targetId: 'wahl' },
      { id: 'zwei', sourceId: 'wahl', targetId: 'ende', condition: 'start.go == true' },
      { id: 'sonst', sourceId: 'wahl', targetId: 'mensch' },
      { id: 'drei', sourceId: 'mensch', targetId: 'ende' }
    ]
  }
  const git = { workflow: { head: async () => ({ value: head }) }, review: { head: async () => ({ value: head }) } }
  const made = await runsWorld(rule, { [path]: text }, (files) => {
    const board = createBoard({ files, watcher: fakeFileWatcher(), log: { error: vi.fn() } })
    const plans = [readCheckPlan('standard · Bau · workflow:bauen@v1')]
    board.state.assignments = { read: () => ({ criteria: ['Baut'], plans }) } as unknown as NonNullable<
      BoardState['assignments']
    >
    return { board, git }
  })
  await made.begin()
  const input = { path, hash: sha256OfText(text), index: 0, head, id: 'bauen', version: 'v1' }
  const { runId } = ok(await made.app.ask(root, (runs) => runs.repeat(input)))
  const { window, cli } = await boardFaces(made.app.services as unknown as EnvironmentServices, 'see', root)
  const shown = await window('workflows.run-basis', { runId, head: 'b'.repeat(40) })
  expect(shown).toMatchObject({ basis: { original: { commit: head }, current: { commit: 'b'.repeat(40) } } })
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
