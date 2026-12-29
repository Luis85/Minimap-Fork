/**
 * Einen Workflow als Skill schreiben, umbenennen und entfernen (workflow-board/87): Nur der Mensch am Fenster löst es aus.
 * Fenster und Operation gehen zum selben Handler und hinterlassen dieselben Dateien; ein Ordner ohne Marker dieses
 * Workflows bleibt Byte für Byte, wie er ist.
 */
import { describe, expect, it } from 'vitest'
import { createAgentApiGate, type RecognizedCaller } from '@src/main/agent-api'
import { workflowSkillHandlers } from '@src/main/agent-api/workflows/skill-handlers'
import { routeWorkflows } from '@src/main/ipc/routes/workflows'
import type { WindowConnection } from '@src/main/ports/connection'
import * as skills from '@src/shared/agent-api/operations/write-workflows-as-skills'
import { workflows } from '@src/shared/contract/workflows'
import type { SkillStatus } from '@src/shared/workflows/skill'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex, ownAgent, U } from '@tests/support/agent-api-example'
import { boardFaces } from '@tests/support/board-faces'
import { routeHarness } from '@tests/support/route-harness'
import { skillExamples } from '@tests/support/skill-examples'
import { gateOfBoard, windowOperations } from '@tests/support/window-operations'
import { workflowProject } from '@tests/support/workflow-project'

const operations = Object.values(skills)
/** Der Skill-Ordner in `.agents/skills/` gehört dazu, der in `.claude/skills/` fehlt noch. */
const PROJECT = await workflowProject('Review')
const { id, skill } = PROJECT
const OF = { id, version: '1' }
const AGENTS = `.agents/skills/${skill}`
const CLAUDE = `.claude/skills/${skill}`
const ANSWERS = [
  ['skill-write', workflows.skillWrite],
  ['skill-rename', workflows.skillRename],
  ['skill-remove', workflows.skillRemove]
] as const

type Shown = Extract<SkillStatus, { name: string }>

async function world(more: Readonly<Record<string, string>> = {}) {
  const memory = memoryFiles({ ...PROJECT.files, ...more })
  const page = fakePage(1) as WindowConnection
  const parts = boardParts(memory, [{ page, environment: { path: U, name: 'U' } }])
  const services = servicesOf(boardServicesOver(parts), () => [U])
  const { call } = routeHarness<WindowConnection>((router) =>
    routeWorkflows(router, windowOperations(services, parts.registry as never))
  )
  const gate = gateOfBoard(services)
  const { cli } = await boardFaces(services, 'control')
  return {
    ...{ services, cli },
    window: (entry: Parameters<typeof call>[0], input: unknown) => call(entry, input as never, page),
    async owner(verb: string, input: object): Promise<unknown> {
      const caller = { kind: 'owner', environment: U } as const
      const answer = await gate.forWindow.answer({ operation: `workflows.${verb}`, caller, input })
      return 'value' in answer ? answer.value : answer
    },
    async shown() {
      const state = (await call(workflows.skillState, OF as never, page)) as Shown
      return state.targets
    },
    contents: () =>
      Object.fromEntries([...memory.contents()].map(([path, data]) => [path, Buffer.from(data).toString()]))
  }
}
type World = Awaited<ReturnType<typeof world>>

/** Die Aufträge gegen den gezeigten Stand, wie der Dialog sie schickt. */
async function ordersOf(one: World, replace = false) {
  const shown = await one.shown()
  const targets = shown.map(({ target, token }) => ({ target, token }))
  const removal = shown.map(({ target, folder, removeToken }) => ({ target, folder, token: removeToken }))
  return {
    ...{ 'skill-write': { ...OF, replace, targets }, 'skill-rename': { ...OF, replace, targets } },
    'skill-remove': { id, replace, targets: removal }
  }
}
const without = (contents: Readonly<Record<string, string>>, folder: string) =>
  Object.fromEntries(Object.entries(contents).filter(([path]) => !path.startsWith(`${folder}/`)))

describe('Wer', () => {
  it('Agent, eigener Lauf, Client, Gerät, Erweiterung und CLI erreichen keine, auch nicht mit „Steuern“', async () => {
    const one = await world()
    const gate = createAgentApiGate({
      operations,
      handlers: workflowSkillHandlers({ services: one.services }) as never,
      access: { check: () => ({ ok: true, level: 'control' }), peek: () => ({ ok: true, level: 'control' }) },
      devices: { recognize: () => ({ id: 'telefon', control: true, start: true }), onChange: () => () => {} },
      contributed: {
        ...{ operations: [], handlerFor: () => undefined, instructionsFor: () => [] },
        // Die Erweiterung nennt jede unter `calls`.
        callsOf: () => operations.map(({ id: operation }) => operation),
        onChange: () => ({ dispose() {} })
      },
      isOpen: () => true
    })
    const device = gate.forDevice('telefon', { session: () => U, project: () => U, hasWindow: () => true })
    const run = { provider: 'claude', workdir: U, runId: 'lauf' } as const
    const callers = [
      { ...codex, environment: U },
      { ...ownAgent, environment: U },
      { ...ownAgent, environment: U, run }
    ] as RecognizedCaller[]
    const inputs: Record<string, object> = Object.fromEntries(
      Object.entries(await ordersOf(one, true)).map(([verb, input]) => [`workflows.${verb}`, input])
    )
    const before = one.contents()
    expect(Object.keys(inputs).toSorted()).toEqual(operations.map(({ id: operation }) => operation).toSorted())
    for (const { id: operation } of operations) {
      const input = inputs[operation]!
      for (const caller of callers) {
        expect(await gate.answer({ operation, caller, input }), operation).toEqual({ reason: 'human-only' })
        expect(gate.available(caller)).toEqual([])
      }
      expect(await gate.forExtension('uhr').call(operation, input, { environment: U })).toEqual({
        reason: 'human-only'
      })
      expect(await device.call(operation, input), operation).toEqual({ reason: 'no-access' })
      expect(await one.cli(operation, input), operation).toEqual({ reason: 'human-only' })
    }
    expect(one.contents()).toEqual(before)
  })
})

describe('Schreiben, umbenennen, entfernen', () => {
  it.each(ANSWERS)(
    '%s: Fenster und Operation antworten gleich und hinterlassen dieselben Dateien',
    async (verb, entry) => {
      const [byWindow, byGate] = [await world(), await world()]
      const before = byGate.contents()
      const told = await byGate.owner(verb, (await ordersOf(byGate))[verb])
      expect(await byWindow.window(entry, (await ordersOf(byWindow))[verb])).toEqual(told)
      const after = byGate.contents()
      expect(after).toEqual(byWindow.contents())
      const [claude, agents] = {
        'skill-write': [{ ok: true }, { ok: true }],
        'skill-rename': [{ reason: 'not-installed' }, { reason: 'not-renamed' }],
        'skill-remove': [{ reason: 'not-installed' }, { ok: true }]
      }[verb]
      expect(told).toEqual({
        results: [
          { target: 'claude', ...claude },
          { target: 'agents', ...agents }
        ]
      })
      // Außerhalb der beiden Skill-Ordner ändert sich nichts.
      expect(without(without(after, AGENTS), CLAUDE)).toEqual(without(before, AGENTS))
      expect(Object.keys(after).some((path) => path.startsWith(`${CLAUDE}/`))).toBe(verb === 'skill-write')
      expect(Object.keys(after).some((path) => path.startsWith(`${AGENTS}/`))).toBe(verb !== 'skill-remove')
    }
  )

  it('ein Ordner gleichen Namens ohne Marker bleibt unberührt, auch mit „Ersetzen“; der Grund ist foreign', async () => {
    const own = '---\nname: review\ndescription: Von Hand\n---\n\nMein eigener Skill.\n'
    const one = await world({ [`${CLAUDE}/SKILL.md`]: own, [`${CLAUDE}/notizen.md`]: 'Notiz' })
    const orders = await ordersOf(one, true)
    const claudeOnly = <T extends { targets: readonly { target: string }[] }>(order: T) => ({
      ...order,
      targets: order.targets.filter(({ target }) => target === 'claude')
    })
    const before = one.contents()
    for (const [verb, entry] of ANSWERS) {
      const refused = { results: [{ target: 'claude', reason: 'foreign' }] }
      expect(await one.owner(verb, claudeOnly(orders[verb])), verb).toEqual(refused)
      expect(await one.window(entry, claudeOnly(orders[verb])), verb).toEqual(refused)
      expect(one.contents(), verb).toEqual(before)
    }
  })

  it('ein Name, der aus dem Ordner der Skills führt, löscht nichts', async () => {
    const one = await world()
    const before = one.contents()
    for (const folder of ['..', '../..', '../../.minimap', '/u/.minimap', 'a/b', '.']) {
      const removal = { id, replace: true, targets: [{ target: 'agents', folder, token: 'c0ffee' }] }
      expect(await one.owner('skill-remove', removal), folder).toEqual({
        results: [{ target: 'agents', reason: 'file-changed' }]
      })
    }
    expect(one.contents()).toEqual(before)
  })

  it('geschrieben wird nur gegen den gezeigten Stand; von Hand geändert nur mit „Ersetzen“', async () => {
    const one = await world()
    const old = await ordersOf(one)
    const changed = await world({ [`${AGENTS}/SKILL.md`]: `${PROJECT.files[`${AGENTS}/SKILL.md`]}\nVon Hand.\n` })
    const before = changed.contents()
    const agents = <T extends { targets: readonly { target: string }[] }>(order: T) => ({
      ...order,
      targets: order.targets.filter(({ target }) => target === 'agents')
    })
    const said = (reason: string) => ({ results: [{ target: 'agents', reason }] })
    for (const verb of ['skill-write', 'skill-remove'] as const) {
      expect(await changed.owner(verb, agents(old[verb])), verb).toEqual(said('file-changed'))
      expect(await changed.owner(verb, agents((await ordersOf(changed))[verb])), verb).toEqual(said('skill-modified'))
    }
    expect(changed.contents()).toEqual(before)
    expect(await changed.owner('skill-write', agents((await ordersOf(changed, true))['skill-write']))).toEqual({
      results: [{ target: 'agents', ok: true }]
    })
    expect(changed.contents()).toEqual(one.contents())
  })

  it('nach einer Umbenennung des Workflows zieht der Ordner um: der neue ist vollständig, der alte weg', async () => {
    const [byWindow, byGate] = [await world(), await world()]
    for (const [one, rename] of [
      [byGate, (order: object) => byGate.owner('skill-rename', order)],
      [byWindow, (order: object) => byWindow.window(workflows.skillRename, order)]
    ] as const) {
      const definition = { ...PROJECT.definition, name: 'Neuer Name' }
      const saved = (await one.owner('save', { file: PROJECT.draft, revision: PROJECT.revision, definition })) as {
        file: string
        revision: string
      }
      await one.owner('publish', { file: saved.file, revision: saved.revision, version: '2' })
      const state = (await one.window(workflows.skillState, { id, version: '2' })) as Shown
      const targets = state.targets.flatMap(({ target, token }) => (target === 'agents' ? [{ target, token }] : []))
      expect(await rename({ id, version: '2', replace: false, targets })).toEqual({
        results: [{ target: 'agents', ok: true }]
      })
      const paths = Object.keys(one.contents())
      expect(paths).toContain('.agents/skills/neuer-name/SKILL.md')
      expect(paths.filter((path) => path.startsWith(`${AGENTS}/`))).toEqual([])
    }
    expect(byGate.contents()).toEqual(byWindow.contents())
  })

  it('ohne veröffentlichte Fassung schreibt nichts, entfernen geht trotzdem', async () => {
    const one = await world()
    const before = one.contents()
    const examples = skillExamples({ id, version: '9' })
    for (const verb of ['skill-write', 'skill-rename'] as const)
      expect(await one.owner(verb, examples[`workflows.${verb}`]), verb).toEqual({ reason: 'not-published' })
    expect(await one.window(workflows.skillWrite, examples['workflows.skill-write'])).toEqual({
      reason: 'not-published'
    })
    expect(one.contents()).toEqual(before)
  })
})
