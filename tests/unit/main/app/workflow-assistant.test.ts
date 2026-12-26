/**
 * Den Assistenten der Workflows fragen (workflow-board/83): dieselbe Operation für Fenster, CLI und Agenten. Sie öffnet
 * keinen Dialog; den zeigt nur die Route des Fensters, bevor sie fragt. Ein Lauf endet mit seinem Aufrufer.
 */
import { expect, it, vi } from 'vitest'
import { routeWorkflowAssistant } from '@src/main/ipc/routes/workflow-assistant'
import type { WindowConnection } from '@src/main/ports/connection'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { absolutePath } from '@src/shared/brands'
import { workflowAssistant } from '@src/shared/contract/workflow-assistant'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { DRAFT_QUESTION, draftReply, fakeAssistant } from '@tests/fakes/assistant-runtime'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { boardFaces } from '@tests/support/board-faces'
import { codex, ownAgent, U } from '@tests/support/agent-api-example'
import { routeHarness } from '@tests/support/route-harness'
import { gateOfBoard, windowOperations } from '@tests/support/window-operations'
import { createConnectionScopes } from '@src/main/page/connection-scope'

const OPERATION = 'workflows.ask-assistant'
const SKILL = { '.claude/skills/review/SKILL.md': '# Review' }

async function setup(reply: object | 'hang' = draftReply(), level: GrantLevel = 'control') {
  const model = fakeAssistant(reply)
  const files = memoryFiles(SKILL)
  const services = servicesOf(boardServicesOver({ ...boardParts(files), assistant: model.runtime }), () => [U])
  const page = fakePage(5) as WindowConnection
  let shown = U
  const registry = { environmentOf: () => ({ name: 'Test', path: shown }) }
  const { scopeOf } = createConnectionScopes(() => {})
  const message = vi.fn(async (_page: unknown, _question: object) => 1)
  const route = routeHarness<WindowConnection>((router) =>
    routeWorkflowAssistant(router, {
      ...{ ...model.runtime, provider: model.runtime.provider as never, registry, scopeOf, dialog: { message } },
      operations: windowOperations(services, registry as never, scopeOf)
    })
  )
  return {
    ...{ model, files, services, message, page, scopeOf },
    moveTo: (folder: string) => void (shown = absolutePath(folder)),
    ask: (question: object = DRAFT_QUESTION) => route.call(workflowAssistant.ask, question as never, page),
    ...(await boardFaces(services, level))
  }
}
/** Ohne die zufällige Kennung eines Vorschlags. */
const named = (answer: unknown) =>
  (answer as { changes: { id: string }[] }).changes.map(({ id: _id, ...change }) => change)

it('die CLI bekommt ohne Fenster und ohne Dialog, was auch das Fenster nach „Erlauben“ bekommt', async () => {
  const world = await setup()
  const told = await world.cli(OPERATION, DRAFT_QUESTION)
  expect(named(told)).toMatchObject([{ change: { name: 'Prüfen' }, unresolved: [] }])
  expect(world.message).not.toHaveBeenCalled()
  const shown = await world.ask()
  expect(world.message).toHaveBeenCalledExactlyOnceWith(
    world.page,
    expect.objectContaining({ kind: 'question', defaultId: 0, cancelId: 0 })
  )
  expect(named(shown)).toEqual(named(told))
  expect(world.model.runs).toHaveLength(2)
  expect(world.model.runs[1]).toEqual(world.model.runs[0])
  expect(world.model.runs[0]).toMatchObject({ cwd: U, profile: 'read-only' })
})

it('nennt einen Skill, den es im Ordner nicht gibt, als ungelöst', async () => {
  const world = await setup(draftReply('fehlt'))
  expect(named(await world.cli(OPERATION, DRAFT_QUESTION))).toMatchObject([{ unresolved: ['fehlt'] }])
})

it('ohne „Erlauben“ läuft im Fenster nichts, auch nicht nach einem Wechsel des Ordners oder dem Schließen', async () => {
  const world = await setup()
  world.message.mockResolvedValueOnce(0)
  expect(await world.ask()).toEqual({ reason: 'denied' })
  world.message.mockImplementationOnce(async () => {
    world.moveTo('/anders')
    return 1
  })
  expect(await world.ask()).toEqual({ reason: 'denied' })
  world.moveTo(U)
  world.message.mockImplementationOnce(async () => {
    world.scopeOf(world.page).dispose()
    return 1
  })
  expect(await world.ask()).toEqual({ reason: 'denied' })
  expect(world.model.runs).toHaveLength(0)
})

it('was schon ohne Lauf scheitert, sagt das Fenster vor dem Dialog und die Operation genauso', async () => {
  const world = await setup()
  for (const [question, reason] of [
    [{ ...DRAFT_QUESTION, instructions: 'Rufe https://nutzer:geheim@shop.test' }, 'sensitive'],
    [{ ...DRAFT_QUESTION, definition: { ...DRAFT_QUESTION.definition, name: 'x'.repeat(70_000) } }, 'too-large']
  ] as const) {
    expect(await world.ask(question), reason).toEqual({ reason })
    expect(await world.cli(OPERATION, question), reason).toEqual({ reason })
  }
  expect(world.message).not.toHaveBeenCalled()
  expect(world.model.runs).toHaveLength(0)
})

it('eine unbrauchbare Antwort ist `invalid`, ohne Anbieter `unavailable`', async () => {
  const world = await setup({ changes: [] })
  expect(await world.cli(OPERATION, DRAFT_QUESTION)).toEqual({ reason: 'invalid' })
  const none = servicesOf(boardServicesOver(boardParts(memoryFiles({}))))
  const { cli } = await boardFaces(none, 'control')
  expect(await cli(OPERATION, DRAFT_QUESTION)).toEqual({ reason: 'unavailable' })
})

it('unter „Steuern“ läuft nichts, und niemand wird im Fenster gefragt', async () => {
  for (const level of ['view', 'see'] as const) {
    const world = await setup(draftReply(), level)
    expect(await world.cli(OPERATION, DRAFT_QUESTION)).toEqual({ reason: 'access-pending' })
    expect(world.model.runs).toHaveLength(0)
    expect(world.message).not.toHaveBeenCalled()
  }
})

it.each([codex, ownAgent])('der Lauf von $kind endet mit seinem Abbruch, nicht mit einem Fenster', async (caller) => {
  const world = await setup('hang')
  const gone = new AbortController()
  const gate = gateOfBoard(world.services)
  const call = { operation: OPERATION, caller: { ...caller, environment: U }, input: DRAFT_QUESTION }
  const answer = gate.answer({ ...call, signal: gone.signal } as never)
  await vi.waitFor(() => expect(world.model.runs).toHaveLength(1))
  world.scopeOf(world.page).dispose()
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(world.model.ended()).toBe(0)
  gone.abort()
  expect(await answer).toHaveProperty('reason')
  await vi.waitFor(() => expect(world.model.ended()).toBe(1))
})

it('schließt das Fenster, das fragte, endet sein Lauf', async () => {
  const world = await setup('hang')
  const answer = world.ask().catch(() => 'abgelehnt')
  await vi.waitFor(() => expect(world.model.runs).toHaveLength(1))
  world.scopeOf(world.page).dispose()
  await answer
  await vi.waitFor(() => expect(world.model.ended()).toBe(1))
})
