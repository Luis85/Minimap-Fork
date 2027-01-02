/**
 * Fragen der Agenten ohne Fenster (remote-control/431): Handy und Rechner antworten über denselben Controller. Die erste
 * Antwort gilt, und wer eine alte Fassung beantwortet, sieht die neue.
 */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { createInteractionFrame } from '@src/main/interaction-frame'
import { createAnswerHolds, createStoredController } from '@src/main/interaction-mcp'
import { agentQuestionsOf } from '@src/main/ipc/plugins/interactions/agent-questions'
import { absolutePath } from '@src/shared/brands'
import { eventIdFrom, interactionIdFrom } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import { fakePage } from '@tests/fakes/connection'
import { memoryInteractionStore } from '@tests/fakes/interaction-store'
import { sessionA } from '@tests/unit/main/interaction-mcp/harness'

const T0 = Date.parse('2026-12-29T10:00:00Z')
const root = absolutePath('/projekt')
const id = 'i1'
const caller = { environmentId: root, principal: 'claude', sessionId: sessionA, runId: 'run-1' }
const options = [
  { id: 'rot', label: 'Rot', description: 'Warm' },
  { id: 'blau', label: 'Blau' }
]
const choice = { type: 'choice', question: 'Welche Farbe?', options, recommendedId: 'blau' }
const event = (name: string) => eventIdFrom(name)!

async function setup(input: object = { content: choice }) {
  let now = T0
  const { store } = memoryInteractionStore(() => now)
  const controller = createStoredController(
    { now: () => now, newId: () => interactionIdFrom(id)!, newEventId: () => event('c1') },
    store
  )
  const call = (tool: string, given: object) =>
    controller.call(caller, v.parse(interactionRequestSchema, { tool, input: given }), new AbortController().signal)
  expect(await call('create_interaction', { requestKey: 'k1', ...input })).not.toHaveProperty('reason')
  const frame = createInteractionFrame({ controller, newInstance: () => 'g1' })
  const questions = agentQuestionsOf({
    controller,
    now: () => now,
    enabled: () => true,
    holds: createAnswerHolds(() => {})
  })
  return { store, controller, frame, questions, call, later: (ms: number) => (now += ms) }
}

const blue = { action: 'option', version: 1, eventId: event('handy'), optionId: 'blau' } as const

describe('Fragen am Handy', () => {
  it('nennt eine offene Frage mit ihrem Chat und zeigt sie mit ihren Optionen', async () => {
    const { questions } = await setup()
    expect(await questions.list({ root })).toMatchObject({
      value: [{ id, version: 1, session: sessionA, title: 'Welche Farbe?', state: 'open', blocking: true }]
    })
    expect(await questions.read({ root, id })).toMatchObject({
      value: { kind: 'choice', text: 'Welche Farbe?', options, recommendedId: 'blau' }
    })
  })

  it('nimmt eine Auswahl an, und dieselbe noch einmal ist keine zweite Antwort', async () => {
    const { questions, controller } = await setup()
    const taken = { value: { taken: true, question: { state: 'answered', answer: { optionId: 'blau' } } } }
    expect(await questions.answer({ root, id, answer: blue })).toMatchObject(taken)
    expect(await questions.answer({ root, id, answer: blue })).toMatchObject(taken)
    expect(controller.book().interactions[id]?.events).toHaveLength(1)
  })

  it.each([
    [{ action: 'own', version: 1, eventId: event('e'), text: 'Grün' } as const, 'answered', { text: 'Grün' }],
    [{ action: 'decline', version: 1, eventId: event('e') } as const, 'declined', {}]
  ])('nimmt eigene Worte und Ablehnen an: %o', async (answer, state, given) => {
    const { questions } = await setup()
    expect(await questions.answer({ root, id, answer })).toMatchObject({
      value: { taken: true, question: { state, answer: given } }
    })
  })

  it('zeigt die Antwort des Rechners, wenn sie zuerst da war, und ändert nichts', async () => {
    const { questions, frame, controller } = await setup()
    const window = fakePage(1)
    frame.select(window, interactionIdFrom(id)!, { version: 1, optionId: 'rot' })
    const send = { action: 'send', version: 1, eventId: event('rechner'), optionId: 'rot' } as const
    expect(frame.send(window, interactionIdFrom(id)!, send)).not.toHaveProperty('reason')
    for (const answer of [blue, { action: 'own', version: 1, eventId: event('x'), text: 'Grün' } as const])
      expect(await questions.answer({ root, id, answer })).toMatchObject({
        value: { taken: false, question: { state: 'answered', answer: { optionId: 'rot' } } }
      })
    expect(controller.book().interactions[id]?.events).toHaveLength(1)
  })

  it('zeigt die neue Fassung, wenn die Antwort zur alten gehört', async () => {
    const { questions, call } = await setup()
    const content = { ...choice, question: 'Welche Farbe jetzt?' }
    const input = { requestKey: 'u1', interactionId: id, baseVersion: 1, content }
    expect(await call('update_interaction', input)).not.toHaveProperty('reason')
    expect(await questions.answer({ root, id, answer: blue })).toMatchObject({
      value: { taken: false, question: { version: 2, state: 'open', text: 'Welche Farbe jetzt?' } }
    })
  })

  it('nimmt nach dem Ablauf nichts mehr an', async () => {
    const { questions, later } = await setup({ content: choice, expiresAt: new Date(T0 + 60_000).toISOString() })
    later(61_000)
    expect(await questions.answer({ root, id, answer: blue })).toMatchObject({
      value: { taken: false, question: { state: 'expired' } }
    })
  })

  it('lehnt eine Option ab, die es nicht gibt, und eine Frage aus einem anderen Projekt', async () => {
    const { questions } = await setup()
    expect(await questions.answer({ root, id, answer: { ...blue, optionId: 'gelb' } })).toEqual({ reason: 'invalid' })
    const elsewhere = absolutePath('/blog')
    expect(await questions.read({ root: elsewhere, id })).toEqual({ reason: 'missing' })
    expect(await questions.answer({ root: elsewhere, id, answer: blue })).toEqual({ reason: 'missing' })
  })

  it('nennt die Art einer Frage, die nur der Rechner zeigen kann, und bietet keine Option an', async () => {
    const plain = options.map(({ id, label }) => ({ id, label }))
    const question = { id: 'farbe', text: 'Welche Farbe?', options: plain }
    const page = { type: 'custom', html: '<h1>Farben</h1>', question }
    const { questions } = await setup({ content: page, title: 'Farben' })
    const read = await questions.read({ root, id })
    expect(read).toMatchObject({ value: { kind: 'custom', title: 'Farben', state: 'open' } })
    expect(read).not.toHaveProperty('value.options')
    expect(read).toHaveProperty(
      'value.outline',
      plain.map(({ label }) => ({ text: label, depth: 0 }))
    )
    expect(await questions.answer({ root, id, answer: blue })).toEqual({ reason: 'invalid' })
  })

  it('sagt, wenn sich nichts lesen lässt, statt eine leere Liste zu nennen', async () => {
    const { questions, store } = await setup()
    vi.spyOn(store, 'pending').mockReturnValue({ reason: 'unavailable' })
    expect([await questions.list({ root }), await questions.pending({ root })]).toEqual([
      { reason: 'unreadable' },
      { reason: 'unreadable' }
    ])
  })

  it('unterscheidet, ob der Agent die Antwort abholte', async () => {
    const { questions, call } = await setup()
    await questions.answer({ root, id, answer: blue })
    expect(await questions.pending({ root })).toMatchObject({ value: [{ state: 'ready' }] })
    await call('get_response', { interactionId: id, afterSequence: 0 })
    expect(await questions.pending({ root })).toMatchObject({ value: [{ state: 'fetched' }] })
  })

  it('führt nicht auf, was nur zur Kenntnis ist', async () => {
    const { questions } = await setup({ content: choice, mode: 'informational' })
    expect(await questions.list({ root })).toEqual({ value: [] })
  })
})
