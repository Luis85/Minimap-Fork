/**
 * Einen Workflow starten (workflow-board/90): Fenster und CLI erreichen denselben Handler, jede Operation verlangt „Steuern“,
 * keine erteilt ein Recht, und scheitert etwas, steht kein halber Lauf im Journal.
 */
import { describe, expect, it, vi } from 'vitest'
import type { RecognizedCaller } from '@src/main/agent-api'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import { createInteractiveExecutor } from '@src/main/workflows'
import type { Interceptors } from '@src/main/workflows/intercept/registry'
import type { GrantLevel } from '@src/shared/agent-api/access'
import * as starting from '@src/shared/agent-api/operations/start-a-workflow'
import { traitsOf } from '@src/shared/agent-api/define-operation'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { targets } from '@src/shared/provider-settings'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { boardFaces } from '@tests/support/board-faces'
import { activateGranted, grantOf } from '@tests/support/granted-runs'
import { readStream } from '@tests/support/stream-reader'
import { gateOfBoard } from '@tests/support/window-operations'
import { checkedWorld } from '../workflow/runs/checked-world.testutil'
import { ok, pending, root, runsWorld, service, workflow } from '../workflow/runs/runs-harness'

const HOUR = 3_600_000
const everyHour = { kind: 'schedule', minutes: 60, missed: 'ask', limit: 2 }
const definition = workflow([service('eins')], everyHour)
type World = Awaited<ReturnType<typeof runsWorld>>
type Given = Parameters<typeof runsWorld>[2]

const servicesOf = (world: World) => world.app.services as unknown as EnvironmentServices
const keysOf = (plan: { permissions: { key: string }[] }) => plan.permissions.map(({ key }) => key)
const planOf = async (world: World) => ok(await world.app.ask(root, (runs) => runs.preview(world.version))).plan
/** Alles, was die Operationen im Profil ändern könnten. */
const stored = ({ workflows }: World) =>
  JSON.stringify([workflows.runs.read(), workflows.policy.read(), workflows.triggers.read()])

/** Ein Workflow, dem ein Mensch alles erlaubt hat. */
async function granted(given?: Given) {
  const world = await runsWorld(definition, {}, given)
  const plan = await planOf(world)
  ok(await world.app.ask(root, (runs) => runs.grant(grantOf({ plan, keys: keysOf(plan) }))))
  return world
}
/** Dazu die Erteilung für einen Probelauf und seine Kennung. */
async function testable() {
  const world = await runsWorld(definition)
  const right = { kind: 'service-test', ...world.version, nodeId: 'eins', keys: keysOf(await planOf(world)) } as const
  const { runId = '' } = ok(await world.app.ask(root, (runs) => runs.grant(right)))
  return { ...world, input: { ...world.version, nodeId: 'eins', runId, confirmed: true } }
}
/** Ein Zeitplan, der drei Termine verpasst hat und auf eine Entscheidung wartet. */
async function missed() {
  const world = await runsWorld(definition)
  const plan = await planOf(world)
  const input = { plan, keys: keysOf(plan), values: {} }
  ok(await world.app.ask(root, (runs) => activateGranted({ grant: runs.grant, triggers: runs }, input)))
  const next = Date.now() - 3 * HOUR
  world.workflows.triggers.change((state) => {
    Object.assign(state!.entries[0]!, { status: 'waiting', next, missed: 3 })
    return state
  })
  return { ...world, input: { file: world.version.file, next, decision: 'latest' } }
}

/** Je Operation eine Welt, in der sie gelingt, und woran man es sieht. */
const CASES: Record<string, () => Promise<{ world: World; input: object; value: object; changed: () => unknown }>> = {
  'workflows.start': async () => {
    const world = await granted()
    return run(world, world.version)
  },
  'workflows.repeat': async () => {
    const world = await checkedWorld()
    const plan = await planOf(world)
    ok(await world.app.ask(root, (runs) => runs.grant(grantOf({ plan, keys: keysOf(plan) }))))
    return run(world, world.check)
  },
  'workflows.test-service': async () => {
    const world = await testable()
    return { ...run(world, world.input), value: { runId: world.input.runId } }
  },
  'workflows.deactivate': async () => {
    const world = await missed()
    const off = () => expect(world.workflows.triggers.read()).toMatchObject({ value: { entries: [] } })
    return { world, input: { file: world.version.file }, value: {}, changed: off }
  },
  'workflows.catch-up': async () => {
    const world = await missed()
    return { ...run(world, world.input), value: {} }
  }
}
const run = (world: World, input: object) => ({
  ...{ world, input, value: { runId: expect.any(String) } },
  changed: () => expect(world.runs()).toHaveLength(1)
})

it('jede Operation des Anwendungsfalls ist hier genannt, schreibt, verlangt „Steuern“ und ist nicht nur für den Menschen', () => {
  const all = Object.values(starting)
  expect(all.map(({ id }) => id)).toEqual(Object.keys(CASES))
  for (const operation of all) {
    expect([operation.access, operation.effect], operation.id).toEqual(['control', 'write'])
    expect(traitsOf(operation).humanOnly, operation.id).toBe(false)
  }
})

describe.each(Object.entries(CASES))('%s', (operation, setup) => {
  it('Fenster und CLI bekommen dieselbe Antwort, und beide wirken', async () => {
    for (const face of ['window', 'cli'] as const) {
      const { world, input, value, changed } = await setup()
      const faces = await boardFaces(servicesOf(world), 'control', root)
      expect(await faces[face](operation, input), face).toEqual(value)
      changed()
    }
  })

  const levels: [GrantLevel | undefined][] = [[undefined], ['view'], ['see']]
  it.each(levels)('mit der Stufe %s kommt ein Grund, und nichts ändert sich', async (level) => {
    const { world, input } = await setup()
    const before = stored(world)
    const { cli } = await boardFaces(servicesOf(world), level, root)
    expect(await cli(operation, input)).toEqual({ reason: 'access-pending' })
    expect(stored(world)).toBe(before)
    expect(world.execute).not.toHaveBeenCalled()
  })

  const callers: [string, RecognizedCaller][] = [
    ['ein Minimap-Agent', { ...ownAgent, environment: root }],
    ['ein fremder Client', { ...codex, environment: root }]
  ]
  it.each(callers)('%s mit „Steuern“ darf es, ohne Fenster', async (_name, caller) => {
    const { world, input, value, changed } = await setup()
    expect(await gateOfBoard(servicesOf(world)).answer({ operation, caller, input })).toMatchObject({ value })
    changed()
  })

  it('lässt sich das Profil nicht schreiben, ist es unavailable, und kein Auftrag beginnt', async () => {
    for (const fail of [
      () => 'unavailable' as const,
      () => {
        throw new Error('mitten im Schreiben')
      }
    ]) {
      const { world, input } = await setup()
      const before = stored(world)
      for (const part of ['runs', 'triggers'] as const)
        vi.spyOn(world.workflows[part], 'change').mockImplementation(fail)
      const { cli } = await boardFaces(servicesOf(world), 'control', root)
      expect(await cli(operation, input)).toEqual({ reason: 'unavailable' })
      expect(stored(world)).toBe(before)
      expect(world.execute).not.toHaveBeenCalled()
    }
  })
})

describe('Ohne Erteilung', () => {
  it.each(['workflows.start', 'workflows.test-service'])(
    '%s antwortet denied; Register und Laufjournal bleiben, wie sie sind',
    async (operation) => {
      const world = await runsWorld(definition)
      const step = operation === 'workflows.start' ? {} : { nodeId: 'eins', runId: 'erfunden', confirmed: true }
      const before = stored(world)
      const { window, cli } = await boardFaces(servicesOf(world), 'control', root)
      for (const ask of [window, cli])
        expect(await ask(operation, { ...world.version, ...step })).toEqual({ reason: 'denied' })
      expect(stored(world)).toBe(before)
      expect(world.execute).not.toHaveBeenCalled()
    }
  )

  it('auch die Wiederholung einer Prüfung antwortet denied', async () => {
    const world = await checkedWorld()
    const before = stored(world)
    const { cli } = await boardFaces(servicesOf(world), 'control', root)
    expect(await cli('workflows.repeat', world.check)).toEqual({ reason: 'denied' })
    expect(stored(world)).toBe(before)
  })

  it('entzogen gilt sofort: Ein Auslöser holt nichts nach und setzt aus', async () => {
    const world = await missed()
    ok(await world.app.ask(root, (runs) => runs.revoke(world.version.file)))
    const { cli } = await boardFaces(servicesOf(world), 'control', root)
    expect(await cli('workflows.catch-up', world.input)).toEqual({ reason: 'changed' })
    expect(world.runs()).toEqual([])
    expect(await world.app.ask(root, (runs) => runs.triggers())).toMatchObject({
      entries: [{ status: 'paused', reason: 'rights' }]
    })
  })
})

it('ein Probelauf ohne confirmed: true ist eine ungültige Eingabe, und nichts geht nach außen', async () => {
  const world = await testable()
  const { confirmed: _confirmed, ...without } = world.input
  const { window, cli } = await boardFaces(servicesOf(world), 'control', root)
  for (const ask of [window, cli])
    for (const input of [without, { ...without, confirmed: false }])
      expect(await ask('workflows.test-service', input)).toMatchObject({ reason: 'invalid-input' })
  expect(world.runs()).toEqual([])
  expect(world.execute).not.toHaveBeenCalled()
})

describe('Ein Grund', () => {
  it('steht in den Worten des Katalogs, und es beginnt nichts', async () => {
    const world = await granted()
    const { window, cli } = await boardFaces(servicesOf(world), 'control', root)
    const cases: [string, object, string][] = [
      ['workflows.start', { ...world.version, version: 'v9' }, 'changed'],
      ['workflows.start', { ...world.version, file: 'Andere.bpmn' }, 'changed'],
      ['workflows.start', { ...world.version, values: { fremd: 'x' } }, 'inputs'],
      ['workflows.repeat', { ...stale, id: 'bauen', version: 'v1' }, 'changed'],
      ['workflows.catch-up', { file: world.version.file, next: 1, decision: 'skip' }, 'conflict']
    ]
    for (const [operation, input, reason] of cases)
      for (const ask of [window, cli]) expect(await ask(operation, input), operation).toEqual({ reason })
    expect(world.runs()).toEqual([])
  })
  const stale = { path: '.scratch/a/issues/01-a.md', hash: 'h', index: 0, head: 'a'.repeat(40) }

  it('ein beschädigtes Laufjournal ist corrupt, ein Geheimnis in den Werten sensitive', async () => {
    const world = await checkedWorld()
    const plan = await planOf(world)
    ok(await world.app.ask(root, (runs) => runs.grant(grantOf({ plan, keys: keysOf(plan) }))))
    vi.spyOn(world.workflows.runs, 'read').mockReturnValue({ reason: 'corrupt' })
    const { cli } = await boardFaces(servicesOf(world), 'control', root)
    expect(await cli('workflows.repeat', world.check)).toEqual({ reason: 'corrupt' })
    const named = workflow([service('eins')])
    const other = await runsWorld({ ...named, settings: { startFields: [{ name: 'text', type: 'string' }] } })
    const asked = await planOf(other)
    ok(await other.app.ask(root, (runs) => runs.grant(grantOf({ plan: asked, keys: keysOf(asked) }))))
    const faces = await boardFaces(servicesOf(other), 'control', root)
    const values = { 'start.text': 'ghp_' + 'a1B2'.repeat(9) }
    expect(await faces.cli('workflows.start', { ...other.version, values })).toEqual({ reason: 'sensitive' })
    expect(other.runs()).toEqual([])
  })

  it('ein Name, den ein Record still fallen ließe, ist eine ungültige Eingabe', async () => {
    const world = await granted()
    const input = JSON.parse(JSON.stringify({ ...world.version, values: {} }).replace('{}', '{"__proto__":"x"}'))
    const { cli } = await boardFaces(servicesOf(world), 'control', root)
    expect(await cli('workflows.start', input)).toEqual({ reason: 'invalid-input' })
    expect(world.runs()).toEqual([])
  })
})

it('ein Schritt, der ein Fenster braucht, hält ohne Fenster mit „window“; der Start selbst gelingt (workflow-board/78)', async () => {
  const prompt: WorkflowNode = {
    ...{ x: 0, y: 0, width: 40, height: 30, id: 'auftrag', kind: 'prompt' as const },
    settings: { prompt: 'Prüfe', rights: 'read-only', completion: 'confirmation' }
  }
  const send = vi.fn()
  const text = catalogueTexts('de')
  const interactive = createInteractiveExecutor({ send, text, agentFor: () => targets.background })
  const world = await runsWorld(workflow([prompt]), {}, () => ({
    workflowActors: {
      executors: [interactive, { available: () => true, execute: async () => ({ value: { kind: 'complete' } }) }],
      authority: () => ({ allowed: true, connected: true, level: 'full' })
    }
  }))
  const plan = await planOf(world)
  ok(await world.app.ask(root, (runs) => runs.grant(grantOf({ plan, keys: keysOf(plan) }))))
  const { cli } = await boardFaces(servicesOf(world), 'control', root)
  expect(await cli('workflows.start', world.version)).toEqual({ runId: expect.any(String) })
  await vi.waitFor(() => expect(world.last()).toMatchObject({ kind: 'blocked', blockedBy: 'window' }))
  expect(send).not.toHaveBeenCalled()
})

it('gelingt nach der Entscheidung nur das Laufjournal nicht, wartet der Termin weiter und geht nicht verloren', async () => {
  const world = await missed()
  const failing = vi.spyOn(world.workflows.runs, 'change').mockReturnValue('unavailable')
  const { cli } = await boardFaces(servicesOf(world), 'control', root)
  expect(await cli('workflows.catch-up', world.input)).toEqual({})
  expect(world.runs()).toEqual([])
  const waiting = await world.app.ask(root, (runs) => runs.triggers())
  expect(waiting).toMatchObject({ entries: [{ status: 'active', missed: 0, queued: 1 }] })
  failing.mockRestore()
})

describe('Zugleich und mittendrin', () => {
  it('zwei Wiederholungen derselben Prüfung ergeben einen Lauf', async () => {
    const world = await checkedWorld({ asking: true })
    const plan = await planOf(world)
    ok(await world.app.ask(root, (runs) => runs.grant(grantOf({ plan, keys: keysOf(plan) }))))
    pending(world.execute)
    const { window, cli } = await boardFaces(servicesOf(world), 'control', root)
    const [one, two] = await Promise.all([window, cli].map((ask) => ask('workflows.repeat', world.check)))
    expect(one).toEqual({ runId: world.runs()[0]?.runId })
    expect(two).toEqual(one)
    expect(world.runs()).toHaveLength(1)
  })

  it('zwei gleiche Probeläufe und zwei gleiche Entscheidungen: Eine wirkt, die andere nennt den Grund', async () => {
    const probe = await testable()
    const late = await missed()
    for (const [world, operation, value, reason] of [
      [probe, 'workflows.test-service', { runId: probe.input.runId }, 'exists'],
      [late, 'workflows.catch-up', {}, 'conflict']
    ] as const) {
      const { window, cli } = await boardFaces(servicesOf(world), 'control', root)
      const answers = await Promise.all([window, cli].map((ask) => ask(operation, world.input)))
      expect(answers).toEqual(expect.arrayContaining([value, { reason }]))
      expect(world.runs()).toHaveLength(1)
    }
  })

  it('geht der Aufrufer, während die Eingreifer urteilen, beginnt der Lauf ganz oder gar nicht', async () => {
    const over = new AbortController()
    let judged = () => {}
    const judging = new Promise<void>((done) => (judged = done))
    const guard = {
      ...{ id: 'wache', level: 'run', reasons: [] },
      async handle() {
        over.abort()
        judged()
        return { answer: { allow: true } }
      }
    }
    const interceptors = { list: (level: string) => (level === 'run' ? [guard] : []) } as unknown as Interceptors
    const world = await granted(() => ({ interceptors }))
    const caller = { ...codex, environment: root }
    const { signal } = over
    void gateOfBoard(servicesOf(world)).answer({ operation: 'workflows.start', caller, input: world.version, signal })
    await judging
    await vi.waitFor(() => expect(world.last()?.state.status).toBe('completed'))
    expect(world.runs()).toHaveLength(1)
    expect(world.execute).toHaveBeenCalledOnce()
  })
})

it('der Start und das Ausschalten erscheinen in den Strömen ohne erneutes Lesen', async () => {
  const world = await missed()
  const caller = { ...codex, environment: root }
  const gate = gateOfBoard(servicesOf(world))
  const follow = (operation: string) => readStream((signal) => gate.subscribe({ operation, caller, input: {}, signal }))
  const [runs, triggers] = [await follow('workflows.watch-runs'), await follow('workflows.watch-triggers')]
  expect(await runs.next()).toMatchObject({ snapshot: { runs: [] } })
  expect(await triggers.next()).toMatchObject({ snapshot: { entries: [{ status: 'waiting' }] } })
  const { cli } = await boardFaces(servicesOf(world), 'control', root)
  const { runId } = (await cli('workflows.start', world.version)) as { runId: string }
  expect(await runs.next()).toMatchObject({ change: { runs: { order: [runId] } } })
  await cli('workflows.deactivate', { file: world.version.file })
  expect(await triggers.next()).toMatchObject({ change: { entries: [] } })
  await runs.stop()
  await triggers.stop()
})

it('in einer Umgebung, die nicht offen ist, beginnt nichts; Ausschalten geht trotzdem', async () => {
  const world = await missed()
  world.closeEnvironment()
  const before = stored(world)
  const { cli } = await boardFaces(servicesOf(world), 'control', root)
  const closed = { reason: 'environment-not-open' }
  expect(await cli('workflows.start', world.version)).toEqual(closed)
  expect(await cli('workflows.catch-up', world.input)).toEqual(closed)
  expect(stored(world)).toBe(before)
  expect(await cli('workflows.deactivate', { file: world.version.file })).toEqual({})
  expect(world.workflows.triggers.read()).toMatchObject({ value: { entries: [] } })
})
