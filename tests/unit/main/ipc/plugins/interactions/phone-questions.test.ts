/**
 * Fragen der Agenten vom Hauptprozess bis zum Gerät (remote-control/431): dieselbe Erweiterung, derselbe Speicher wie im
 * Fenster. Ein Fall läuft ohne Fenster wie unter `minimap serve`.
 */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { createAnswerHolds, createStoredController } from '@src/main/interaction-mcp'
import { agentQuestionsOf } from '@src/main/ipc/plugins/interactions/agent-questions'
import { localOwner } from '@src/main/ports/connection'
import type { RemoteSources } from '@src/main/device-sessions'
import type { SessionId } from '@src/shared/brands'
import { eventIdFrom, interactionIdFrom } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import type { RemoteAnswer } from '@src/shared/remote/question'
import { memoryInteractionStore } from '@tests/fakes/interaction-store'
import { inTerminal, root, shared } from '@tests/unit/main/remote-control/computer'

const content = {
  type: 'choice',
  question: 'Welche Farbe?',
  options: [
    { id: 'rot', label: 'Rot' },
    { id: 'blau', label: 'Blau' }
  ]
}

async function asked(place: 'App' | 'Server' = 'App', mode: 'complete' | 'wait' = 'complete') {
  const now = () => Date.parse('2026-12-29T10:00:00Z')
  let created = 0
  let events = 0
  const controller = createStoredController(
    { now, newId: () => interactionIdFrom(`frage-${++created}`)!, newEventId: () => eventIdFrom(`e-${++events}`)! },
    memoryInteractionStore(now).store
  )
  const state: { isOn: boolean; broken?: () => never } = { isOn: true }
  const agentQuestions: RemoteSources['agentQuestions'] = () =>
    state.broken
      ? { list: state.broken, read: state.broken, answer: state.broken, pending: state.broken, held: state.broken }
      : state.isOn
        ? agentQuestionsOf({ controller, now, enabled: () => true, holds: createAnswerHolds(() => {}) })
        : undefined
  const parts = await shared({ mode, sources: { agentQuestions } })
  if (place === 'Server') {
    parts.windows.splice(0)
    Object.assign(parts.sources, { openEnvironments: () => [root], ownerOf: () => localOwner(() => true) })
  }
  const { sessionId, start } = await parts.open()
  await start()
  const ask = (more: object = {}, sessionId_: SessionId = sessionId) =>
    controller.call(
      { environmentId: root, principal: 'claude', sessionId: sessionId_, runId: 'lauf' },
      v.parse(interactionRequestSchema, {
        tool: 'create_interaction',
        input: { requestKey: `k${created}`, content, ...more }
      }),
      new AbortController().signal
    )
  await ask()
  const row = async () => (await parts.chat.list()).find(({ kind }) => kind === 'native')!
  const { id } = await row()
  const answer = (given: Partial<RemoteAnswer['answer']> = {}, question = 'frage-1') =>
    parts.chat.answer({
      ...{ session: id, question },
      answer: { version: 1, eventId: eventIdFrom('handy')!, action: 'option', optionId: 'blau', ...given }
    } as RemoteAnswer)
  return { ...parts, state, controller, ask, row, id, answer, view: () => parts.chat.read(id) }
}

it.each(['App', 'Server'] as const)(
  '%s: Die Frage steht als „Braucht dich“ da und ist nach der Antwort überall weg',
  async (place) => {
    const { row, view, answer, controller } = await asked(place)
    expect(await row()).toMatchObject({ status: 'needs-you', asks: { kind: 'question', subject: 'Welche Farbe?' } })
    // Im Chat dasselbe wie in der Liste: Solange eine Frage wartet, ist er nicht frei.
    expect(await view()).toMatchObject({
      status: 'needs-you',
      questions: [{ id: 'frage-1', state: 'open', options: content.options }]
    })

    expect(await answer()).toMatchObject({ taken: true, question: { state: 'answered', answer: { optionId: 'blau' } } })

    expect(await row()).not.toHaveProperty('asks')
    expect((await row()).status).not.toBe('needs-you')
    const after = await view()
    expect(after?.questions).toMatchObject([{ state: 'answered' }])
    expect(after?.status).not.toBe('needs-you')
    expect(controller.book().interactions['frage-1']?.events).toHaveLength(1)
  }
)

it('arbeitet der Agent neben seiner Frage weiter, bleibt der offene Chat am Arbeiten', async () => {
  const { row, view } = await asked('App', 'wait')
  expect(await row()).toMatchObject({ status: 'needs-you' })
  expect(await view()).toMatchObject({ status: 'running', questions: [{ state: 'open' }] })
})

it('die zweite Antwort zählt nicht, bekommt die erste zu sehen und hinterlässt keinen Vermerk', async () => {
  const { answer, sources } = await asked()
  await answer()
  expect(await answer({ eventId: eventIdFrom('anderes')!, optionId: 'rot' } as never)).toMatchObject({
    taken: false,
    question: { state: 'answered', answer: { optionId: 'blau' } }
  })
  const senderOf = (event: string) => sources.answerSenders.of('irgendeine' as SessionId, event)
  expect(senderOf('handy')).toHaveProperty('device')
  expect(senderOf('anderes')).toEqual({ reason: 'unknown' })
})

it('ohne das Recht für Freigaben lässt sie sich lesen, aber weder beantworten noch ablehnen', async () => {
  const { stock, view, answer, controller } = await asked()
  await stock.devices.setRights(stock.devices.list()[0]!.id, { control: false, start: true })
  expect((await view())?.questions).toHaveLength(1)
  expect(await answer()).toEqual({ reason: 'gone' })
  expect(await answer({ action: 'decline' })).toHaveProperty('reason')
  expect(controller.book().interactions['frage-1']?.events).toEqual([])
})

it('ein Chat nennt und beantwortet nur seine eigenen Fragen', async () => {
  const { ask, view, answer } = await asked()
  await ask({}, inTerminal('fremd').id)
  expect((await view())?.questions).toHaveLength(1)
  expect(await answer({}, 'frage-2')).toEqual({ reason: 'gone' })
})

it('ist die Erweiterung aus, gibt es am Handy keine Fragen', async () => {
  const { state, row, view, answer } = await asked()
  state.isOn = false
  expect(await row()).not.toHaveProperty('asks')
  expect(await view()).not.toHaveProperty('questions')
  expect(await answer()).toEqual({ reason: 'gone' })
})

it.each([
  [
    'wirft',
    () => {
      throw new Error('Erweiterung interactions läuft nicht')
    }
  ],
  ['antwortet „unavailable“', async () => ({ reason: 'unavailable' })]
] as const)('startet die Erweiterung nicht (%s), fehlen nur die Fragen, nicht der Chat', async (_name, broken) => {
  const { state, row, view, answer } = await asked()
  state.broken = broken as () => never
  expect(await row()).not.toHaveProperty('asks')
  expect(await view()).toBeDefined()
  expect(await view()).not.toHaveProperty('questions')
  expect(await answer()).toHaveProperty('reason')
})
