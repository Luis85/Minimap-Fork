/**
 * Entscheiden, was Workflows dürfen (workflow-board/89): Nur der Mensch am Fenster erteilt, entzieht, speichert ein Geheimnis
 * und schaltet ein. Erteilen startet nichts, Starten erteilt nichts, und ein unlesbares Register erteilt nichts (E136).
 */
import { describe, expect, it, vi } from 'vitest'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { Interceptors } from '@src/main/workflows/intercept/registry'
import type { RecognizedCaller } from '@src/main/agent-api'
import * as rights from '@src/shared/agent-api/operations/decide-what-workflows-may-do'
import * as reading from '@src/shared/agent-api/operations/read-the-workflow-runs'
import { traitsOf } from '@src/shared/agent-api/define-operation'
import { workflowsList } from '@src/shared/agent-api/operations/read-the-workflows'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { createWorkflowLibrary } from '@src/main/workflows'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeWorkflowCipher } from '@tests/fakes/workflow-cipher'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { gateOfBoard } from '@tests/support/window-operations'
import { firstOf } from '@tests/support/stream-reader'
import { ok, root, runsWorld, service, workflow } from '../workflow/runs/runs-harness'

const everyHour = { kind: 'schedule', minutes: 60, missed: 'latest', limit: 1 }
const definition = workflow([service('eins'), service('zwei')], everyHour)
type World = Awaited<ReturnType<typeof runsWorld>>

/** Das Tor über den Läufen einer Umgebung ohne Fenster, gefragt als der Mensch. */
function atWindow(world: World, environment: AbsolutePath = root) {
  const gate = gateOfBoard(world.app.services as unknown as EnvironmentServices)
  return {
    gate,
    async human(operation: string, input: object): Promise<Record<string, unknown>> {
      const given = operation === 'workflows.grant' ? { right: input } : input
      const answer = await gate.forWindow.answer({
        ...{ operation, input: given },
        caller: { kind: 'owner', environment }
      })
      return 'value' in answer ? { value: answer.value } : { ...answer }
    }
  }
}
const planOf = async (world: World, environment: AbsolutePath = root) =>
  ok(
    await (world.app.services as unknown as EnvironmentServices).use(
      'workflowRuns',
      { caller: { kind: 'owner' }, environment },
      (runs) => runs.preview(world.version)
    )
  ).plan
const keysOf = (plan: { permissions: { key: string }[] }) => plan.permissions.map(({ key }) => key)
const register = (world: World) => {
  const read = world.workflows.policy.read()
  return 'reason' in read ? [] : (read.value?.projects ?? [])
}
const grants = (world: World, environment: AbsolutePath = root) =>
  register(world).find((one) => one.environment === environment)?.grants ?? []

describe('Wer', () => {
  const ownRun = {
    ...{ ...ownAgent, environment: root },
    run: { provider: 'claude', workdir: root, runId: 'r' }
  } as RecognizedCaller
  const callers: [string, RecognizedCaller][] = [
    ['ein Minimap-Agent', { ...ownAgent, environment: root }],
    ['ein eigener Lauf', ownRun],
    ['ein fremder Client', { ...codex, environment: root }]
  ]
  it.each(callers)(
    '%s bekommt auch mit „Steuern“ für jede Operation human-only, und nichts ändert sich',
    async (_name, caller) => {
      const world = await runsWorld(definition, {}, () => ({ workflowCipher: fakeWorkflowCipher() }))
      const plan = await planOf(world)
      const { gate } = atWindow(world)
      const inputs: Record<string, object[]> = {
        'workflows.grant': [
          { kind: 'version', ...world.version, keys: keysOf(plan) },
          { kind: 'service-test', ...world.version, nodeId: 'eins', keys: keysOf(plan) },
          { kind: 'interceptor', runId: 'lauf', sequence: 1, interceptor: 'wache' }
        ],
        'workflows.revoke': [{ file: world.version.file }],
        'workflows.save-secret': [{ name: 'registry', value: 'sehr-geheim' }],
        'workflows.activate': [{ plan, values: {} }]
      }
      const before = JSON.stringify([register(world), world.workflows.triggers.read()])
      for (const { id, access, effect } of Object.values(rights)) {
        expect([access, effect], id).toEqual(['control', 'write'])
        for (const input of inputs[id] ?? [undefined])
          expect(await gate.answer({ operation: id, caller, input }), id).toEqual({ reason: 'human-only' })
      }
      expect(JSON.stringify([register(world), world.workflows.triggers.read()])).toBe(before)
      expect(world.runs()).toEqual([])
    }
  )

  it('jede Operation des Anwendungsfalls trägt „nur der Mensch“', () => {
    for (const operation of Object.values(rights)) expect(traitsOf(operation).humanOnly, operation.id).toBe(true)
  })
})

describe('Erteilen', () => {
  it('die Rechte einer Fassung: das Register ändert sich, kein Lauf startet, und erst danach geht der Start', async () => {
    const world = await runsWorld(definition)
    const { human } = atWindow(world)
    const plan = await planOf(world)
    const start = () => world.app.ask(root, (runs) => runs.start({ plan, values: {} }))
    expect(await start()).toEqual({ reason: 'denied' })
    const grant = { kind: 'version', ...world.version }
    expect(await human('workflows.grant', { ...grant, keys: [] })).toEqual({ reason: 'denied' })
    expect(grants(world)).toEqual([])
    expect(await human('workflows.grant', { ...grant, keys: keysOf(plan) })).toEqual({ value: {} })
    expect(grants(world)).toEqual([{ file: world.version.file, keys: keysOf(plan) }])
    expect(world.runs()).toEqual([])
    expect(world.execute).not.toHaveBeenCalled()
    ok(await start())
    expect(world.runs()).toHaveLength(1)
    expect(await human('workflows.revoke', { file: world.version.file })).toEqual({ value: {} })
    expect(grants(world)).toEqual([])
    expect(await start()).toEqual({ reason: 'denied' })
  })

  it('die Rechte aufgerufener Workflows: alle oder keine', async () => {
    const world = await runsWorld(definition)
    const called: WorkflowNode = {
      ...{ ...service('eins'), kind: 'call' as const, calledWorkflowId: 'bauen', calledVersion: 'v1' },
      settings: { calledFile: world.version.file, outputs: [] }
    }
    const library = createWorkflowLibrary(world.files, root)
    const caller = { ...workflow([called]), id: 'rufer', name: 'Rufer' }
    const draft = ok(await library.create({ file: 'Rufer.bpmn', definition: caller }))
    const { file } = ok(await library.publish({ file: draft.file, revision: draft.revision, version: 'v1' }))
    const version = { id: 'rufer', version: 'v1', file }
    const { plan, calls = [] } = ok(await world.app.ask(root, (runs) => runs.preview(version)))
    const { human } = atWindow(world)
    const grant = { kind: 'version', ...version, keys: keysOf(plan) }
    expect(await human('workflows.grant', grant)).toEqual({ reason: 'denied' })
    expect(grants(world)).toEqual([])
    const all = calls.map((one) => ({ file: one.plan.file, keys: keysOf(one.plan) }))
    expect(await human('workflows.grant', { ...grant, calls: all })).toEqual({ value: {} })
    expect(
      grants(world)
        .map((one) => one.file)
        .toSorted()
    ).toEqual([world.version.file, file].toSorted())
    expect(world.runs()).toEqual([])
    // Entzieht jemand nur die des aufgerufenen, startet auch der Aufrufer nicht mehr.
    await human('workflows.revoke', { file: world.version.file })
    expect(await world.app.ask(root, (runs) => runs.start({ plan, values: {} }))).toEqual({
      ...{ reason: 'denied', workflow: 'Bauen' }
    })
  })

  it('ein Probelauf: nur dieser Schritt, nur unter der genannten Kennung, und er zählt nicht als Freigabe der Fassung', async () => {
    const world = await runsWorld(definition)
    const { human } = atWindow(world)
    const plan = await planOf(world)
    const grant = { kind: 'service-test', ...world.version, nodeId: 'eins', keys: keysOf(plan) }
    const { value } = (await human('workflows.grant', grant)) as { value: { runId: string } }
    expect(grants(world)).toEqual([{ file: world.version.file, keys: keysOf(plan), testRun: value.runId }])
    expect(world.runs()).toEqual([])
    const run = { plan, values: {} }
    const probe = (runId: string) =>
      world.app.ask(root, (runs) => runs.testService({ run, nodeId: 'eins', runId, confirmed: true }))
    expect(await world.app.ask(root, (runs) => runs.start(run))).toEqual({ reason: 'denied' })
    expect(await probe('eine-andere')).toEqual({ reason: 'denied' })
    expect(await probe(value.runId)).toEqual({ runId: value.runId })
    // Dieselbe Kennung startet kein zweites Mal.
    expect(await probe(value.runId)).toHaveProperty('reason')
    expect(world.runs()).toHaveLength(1)
  })

  it('die Zustimmung für einen Eingreifer: nur für den, der sie erbat, und der Lauf geht dabei nicht weiter', async () => {
    const authorize = vi.fn(() => true)
    const failure = { failure: 'permission' } as const
    const guard = { id: 'wache', level: 'run', reasons: [], authorize, handle: async () => failure } as const
    const interceptors = { list: (level: string) => (level === 'run' ? [guard] : []) } as unknown as Interceptors
    const world = await runsWorld(definition, {}, () => ({ interceptors }))
    const runId = await world.begin()
    const { human } = atWindow(world)
    const sequence = world.last()!.sequence
    const grant = { kind: 'interceptor', runId, sequence, interceptor: 'wache' }
    expect(await human('workflows.grant', { ...grant, interceptor: 'fremd' })).toEqual({ reason: 'denied' })
    expect(await human('workflows.grant', { ...grant, sequence: 9 })).toEqual({ reason: 'conflict' })
    expect(await human('workflows.grant', { ...grant, runId: 'fehlt' })).toEqual({ reason: 'missing' })
    expect(authorize).not.toHaveBeenCalled()
    expect(await human('workflows.grant', grant)).toEqual({ value: {} })
    expect(authorize).toHaveBeenCalledExactlyOnceWith(root, runId)
    expect(world.last()?.sequence).toBe(sequence)
    expect(world.execute).not.toHaveBeenCalled()
  })

  it('entzieht jemand die Rechte, während ein Eingreifer urteilt, startet der Lauf nicht', async () => {
    const guard = {
      ...{ id: 'wache', level: 'run', reasons: [] },
      async handle() {
        await world.app.ask(root, (runs) => runs.revoke(world.version.file))
        return { answer: { allow: true } }
      }
    }
    const interceptors = { list: (level: string) => (level === 'run' ? [guard] : []) } as unknown as Interceptors
    const world: World = await runsWorld(definition, {}, () => ({ interceptors }))
    await expect(world.begin()).rejects.toThrow('denied')
    expect(world.runs()).toEqual([])
  })
})

it('Einschalten verlangt die Erteilung und erteilt selbst nichts', async () => {
  const world = await runsWorld(definition)
  const { human } = atWindow(world)
  const plan = await planOf(world)
  const activation = { plan, values: {}, parallel: 2 }
  expect(await human('workflows.activate', activation)).toEqual({ reason: 'denied' })
  expect(grants(world)).toEqual([])
  await human('workflows.grant', { kind: 'version', ...world.version, keys: keysOf(plan) })
  expect(await human('workflows.activate', activation)).toEqual({ value: {} })
  expect(await world.app.ask(root, (runs) => runs.triggers())).toMatchObject({
    entries: [{ id: 'bauen', status: 'active', parallel: 2 }]
  })
})

it('jeder Ordner hat seine eigenen Rechte, Geheimnisse und Auslöser, auch bei gleichem Workflow und ohne Fenster', async () => {
  const other = absolutePath('/andere')
  const opener = { openEnvironments: () => [root, other] }
  const world = await runsWorld(definition, {}, () => ({ opener, workflowCipher: fakeWorkflowCipher() }))
  world.app.services.environmentOpened()
  const plan = await planOf(world)
  const here = atWindow(world)
  const there = atWindow(world, other)
  const grant = { kind: 'version', ...world.version, keys: keysOf(plan) }
  expect(await here.human('workflows.grant', grant)).toEqual({ value: {} })
  expect(await here.human('workflows.save-secret', { name: 'registry', value: 'sehr-geheim' })).toEqual({ value: {} })
  expect(grants(world, other)).toEqual([])
  expect(register(world).find((one) => one.environment === other)?.secrets ?? []).toEqual([])
  expect(await there.human('workflows.activate', { plan, values: {} })).toEqual({ reason: 'denied' })
  expect(await here.human('workflows.activate', { plan, values: {} })).toEqual({ value: {} })
  expect(await there.human('workflows.revoke', { file: world.version.file })).toEqual({ value: {} })
  expect(grants(world)).toHaveLength(1)
})

describe('Das Register', () => {
  it.each(['schon beim Öffnen', 'erst danach'])(
    'ist es %s nicht lesbar, gilt nichts als erteilt: Start antwortet denied',
    async (when) => {
      const world = await runsWorld(definition)
      const plan = await planOf(world)
      await atWindow(world).human('workflows.grant', { kind: 'version', ...world.version, keys: keysOf(plan) })
      vi.spyOn(world.workflows.policy, 'read').mockReturnValue({ reason: 'unavailable' })
      if (when !== 'erst danach') world.app.dispose()
      const app = when === 'erst danach' ? world.app : world.start()
      expect(await app.ask(root, (runs) => runs.start({ plan, values: {} }))).toEqual({ reason: 'denied' })
      expect(await app.ask(root, (runs) => runs.activate({ plan, values: {} }))).toHaveProperty('reason')
      expect(world.runs()).toEqual([])
      expect(world.execute).not.toHaveBeenCalled()
    }
  )

  it('der Wert eines Geheimnisses steht in keiner Antwort, keinem Protokoll, keinem Ereignis und nicht im Profil', async () => {
    const value = 'sehr-geheim-4711'
    const events = recordingEvents()
    const said: unknown[] = []
    for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const)
      vi.spyOn(console, level).mockImplementation((...parts) => void said.push(parts))
    const world = await runsWorld(definition, {}, () => ({ events, workflowCipher: fakeWorkflowCipher() }))
    const { human, gate } = atWindow(world)
    const answers: unknown[] = [await human('workflows.save-secret', { name: 'registry', value })]
    expect(answers).toEqual([{ value: {} }])
    expect(register(world)[0]?.secrets).toMatchObject([{ name: 'registry' }])
    // Auch abgewiesene Eingaben nennen ihn nicht.
    answers.push(await human('workflows.save-secret', { name: 'mit leer', value }))
    answers.push(await human('workflows.save-secret', { name: 'registry', value, umgebung: value }))
    const plan = await planOf(world)
    answers.push(await human('workflows.grant', { kind: 'version', ...world.version, keys: [...keysOf(plan), value] }))
    await human('workflows.grant', { kind: 'version', ...world.version, keys: keysOf(plan) })
    // Ein Schritt, der es zurückgibt, bringt es weder ins Journal noch in eine Antwort.
    world.execute.mockResolvedValueOnce({ value: { kind: 'complete', outputs: { text: `Token ${value}` } } })
    const started = await world.app.ask(root, (runs) => runs.start({ plan, values: {} }))
    expect(started).toHaveProperty('runId')
    await vi.waitFor(() => expect(world.last()?.kind).not.toBe('start'))
    for (const operation of [...Object.values(reading), workflowsList]) {
      const caller = { ...codex, environment: root }
      const { id } = operation
      const input =
        id === 'workflows.effect-plan'
          ? world.version
          : id === 'workflows.run-basis'
            ? { runId: 'fehlt', head: 'a'.repeat(40) }
            : id === 'workflows.show-run'
              ? { run: 'fehlt' }
              : {}
      answers.push(
        'snapshot' in operation
          ? await firstOf((signal) => gate.subscribe({ operation: id, caller, input, signal }))
          : await gate.answer({ operation: id, caller, input })
      )
    }
    expect(answers).toHaveLength(14)
    const profile = [world.workflows.policy.read(), world.workflows.runs.read(), world.workflows.triggers.read()]
    expect(JSON.stringify([answers, said, events.events, profile])).not.toContain(value)
  })
})
