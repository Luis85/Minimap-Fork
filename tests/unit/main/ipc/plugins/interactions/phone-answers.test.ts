/**
 * Eine Antwort bringt den Agenten von selbst weiter (remote-control/432): die echte Erweiterung über ihrem Speicher, echte
 * Chats und Geräte; nur der Anbieter ist eine Attrappe, und die Uhr stellt der Test.
 */
import * as v from 'valibot'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { answersFromComputer } from '@src/main/interaction-mcp'
import type { AnswerHold } from '@src/shared/interactions/answer-hold'
import { interactionIdFrom } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import { root } from '@tests/unit/main/remote-control/computer'
import { app, asked, disk, stopAll, woke, type App } from './answered-chats'

afterEach(stopAll)

it.each(['claude', 'codex', 'gemini', 'ollama'])(
  '%s: wartet der Agent nicht mehr, geht sein Chat mit der Antwort von selbst weiter',
  async (name) => {
    const running = await app(disk(), { name })
    const { sessionId, id } = await asked(running)
    expect(woke(running)).toEqual([])

    await running.answer(id)
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
    const [run] = woke(running)
    expect(run!.input.sessionId).toBe(sessionId)
    expect(run!.input.prompt).toContain(id)
    expect(run!.input.prompt).not.toContain('Blau')

    await running.fetch(sessionId, id)
    run!.finish('Danke.')
    await running.settled()
    expect(woke(running)).toHaveLength(1)
    expect(running.holds.of(id)).toBeUndefined()
    const found = running.sessions.find(root, sessionId)
    expect('value' in found && found.value.entry.conversation.history.at(-1)).toMatchObject({
      woken: [{ by: 'answer', question: 'Welche Farbe?' }]
    })
  }
)

describe('Wartet der Agent noch', () => {
  /** Der Lauf ist noch da und wartet mit `wait_for_response`. */
  async function waiting() {
    const running = await app()
    const { sessionId, start } = await running.open('Los')
    await start()
    const id = await running.ask(sessionId)
    const wait = () =>
      running.controller.call(
        { environmentId: root, principal: 'claude', sessionId, runId: 'lauf' },
        v.parse(interactionRequestSchema, {
          tool: 'wait_for_response',
          input: { interactionId: id, afterSequence: 0, waitMs: 30_000 }
        }),
        new AbortController().signal
      )
    return { ...running, running, sessionId, id, wait }
  }

  it('wartet er zuerst, bekommt er sie genau einmal, und kein zweiter Lauf beginnt', async () => {
    const { running, sessionId, id, wait } = await waiting()
    const reply = wait()
    await running.answer(id)
    expect(await reply).toMatchObject({ value: { event: { kind: 'answer' } } })
    await running.fetch(sessionId, id)
    running.runs[0]!.finish('Danke.')
    await running.settled()
    expect(woke(running)).toEqual([])
  })

  it('kommt sie zuerst, holt er sie im selben Lauf, und kein zweiter beginnt', async () => {
    const { running, id, wait } = await waiting()
    await running.answer(id)
    await running.settled()
    expect(running.holds.of(id)).toBe('busy')
    expect(await wait()).toMatchObject({ value: { event: { kind: 'answer' } } })
    running.runs[0]!.finish('Danke.')
    await running.settled()
    expect(woke(running)).toEqual([])
  })

  it('arbeitet er an anderem, reiht sie sich ein und geht nach dem Lauf hinaus', async () => {
    const { running, id } = await waiting()
    await running.answer(id)
    await vi.waitFor(() => expect(running.holds.of(id)).toBe('busy'))
    expect(woke(running)).toEqual([])
    running.runs[0]!.finish('Fertig mit dem anderen.')
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
    expect(running.holds.of(id)).toBeUndefined()
  })
})

it('holte der Agent sie ab, ohne sie zu bestätigen, folgt trotzdem kein zweiter Lauf', async () => {
  const running = await app()
  const { sessionId, start } = await running.open('Los')
  await start()
  const id = await running.ask(sessionId)
  await running.answer(id)
  await running.fetch(sessionId, id, false)
  running.runs[0]!.finish('Danke.')
  await running.settled()
  expect(woke(running)).toEqual([])
})

it('zwei Antworten in einem Chat gehen nacheinander hinaus', async () => {
  const running = await app()
  const { sessionId, id } = await asked(running)
  const second = await running.ask(sessionId)
  await running.answer(id)
  await running.answer(second)
  await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  await running.settled()
  expect(woke(running)).toHaveLength(1)
  await running.fetch(sessionId, id)
  woke(running)[0]!.finish('Eins.')
  await vi.waitFor(() => expect(woke(running)).toHaveLength(2))
  expect(woke(running)[1]!.input.prompt).toContain(second)
})

describe('Geht der Chat nicht weiter', () => {
  const eventuallyHeld = (running: App, id: string, hold: AnswerHold) =>
    vi.waitFor(() => expect(running.holds.of(id)).toBe(hold))

  it('bleibt die Antwort gesichert und nennt den Grund; nach dem nächsten Lauf versucht es Minimap wieder', async () => {
    const running = await app()
    const { sessionId, id } = await asked(running)
    const start = vi.spyOn(running.provider, 'start').mockResolvedValue({ reason: 'signed-out' })
    await running.answer(id)
    await eventuallyHeld(running, id, 'failed')
    await running.settled()
    // Der abgelehnte Versuch selbst ist kein Anlass für den nächsten.
    expect(start).toHaveBeenCalledTimes(1)
    expect(running.controller.deliveries(root)).toMatchObject([{ interactionId: id, status: 'outstanding' }])

    start.mockRestore()
    const found = running.sessions.find(root, sessionId)
    if (!('value' in found)) throw Error('Chat fehlt')
    const { startNative } = await import('@src/main/sessions')
    const options = { model: 'm', effort: null, profile: 'read-only' as const }
    const draft = { sessionId, commandId: 'zwei', options, references: [], prompt: 'Weiter' }
    await startNative(found.value, draft, { current: () => true })
    woke(running)[0]!.finish('Ja.')
    await vi.waitFor(() => expect(woke(running)).toHaveLength(2))
    expect(running.holds.of(id)).toBeUndefined()
  })

  it('wartet sie auf einen Ordner, in dem jemand anderes schreibt, und geht dann hinaus', async () => {
    const running = await app()
    const { id } = await asked(running)
    const start = vi.spyOn(running.provider, 'start').mockResolvedValue({ reason: 'folder-busy' })
    await running.answer(id)
    await eventuallyHeld(running, id, 'occupied')
    await running.settled()
    expect(start).toHaveBeenCalledTimes(1)
    start.mockRestore()
    running.pass(15_000)
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })

  it('beginnt nichts in einem geschlossenen Projekt, sondern erst, wenn es wieder offen ist', async () => {
    const running = await app()
    const { id } = await asked(running)
    running.state.open = []
    await running.answer(id)
    await running.settled()
    expect(woke(running)).toEqual([])
    running.state.open = [root]
    running.publish('environment.opened')
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })

  it('beginnt nichts, solange Agenten hier keine Fragen lesen dürfen', async () => {
    const running = await app()
    const { id } = await asked(running)
    running.state.isEnabled = false
    await running.answer(id)
    await eventuallyHeld(running, id, 'off')
    expect(woke(running)).toEqual([])
    running.state.isEnabled = true
    running.publish('interactions.access-changed')
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })

  it('beginnt nichts in einem gelöschten Chat', async () => {
    const running = await app()
    const { sessionId, id } = await asked(running)
    const found = running.sessions.find(root, sessionId)
    if ('value' in found) await found.value.close()
    expect(running.sessions.deleteHistory(root, sessionId)).toEqual({ value: true })
    await running.answer(id)
    await running.settled()
    expect(woke(running)).toEqual([])
  })
})

describe('Endet Minimap zwischen Sichern und Zustellen', () => {
  it('geht die Antwort nach dem Start genau einmal hinaus', async () => {
    const place = disk()
    const before = await app(place)
    const { id } = await asked(before)
    before.stop()
    await before.answer(id)
    expect(woke(before)).toEqual([])

    const after = await app(place)
    await vi.waitFor(() => expect(after.runs).toHaveLength(1))
    expect(after.runs[0]!.input.prompt).toContain(id)
    after.publish('interactions.changed')
    await after.settled()
    expect(after.runs).toHaveLength(1)
  })

  it('ging der Auftrag schon hinaus, folgt kein zweiter, und der Nutzer sieht, dass es offen ist', async () => {
    const place = disk()
    const before = await app(place)
    const { id } = await asked(before)
    await before.answer(id)
    await vi.waitFor(() => expect(woke(before)).toHaveLength(1))
    before.stop()

    const after = await app(place)
    await vi.waitFor(() => expect(after.holds.of(id)).toBe('unclear'))
    await after.settled()
    expect(after.runs).toEqual([])
    expect(after.controller.deliveries(root)).toHaveLength(1)
  })
})

describe('Ist nicht bekannt, von wem sie kam, beginnt nichts von selbst', () => {
  it('auch nicht mit einer alten Antwort beim ersten Start nach dem Update', async () => {
    const place = disk()
    const before = await app(place)
    const { id } = await asked(before)
    before.stop()
    await before.answerAsBefore(id)

    const after = await app(place)
    await vi.waitFor(() => expect(after.holds.of(id)).toBe('unclear'))
    await after.settled()
    expect(after.runs).toEqual([])
    expect(after.controller.deliveries(root)).toHaveLength(1)
  })

  it('auch nicht, wenn sich die Herkunft nicht lesen lässt', async () => {
    const running = await app()
    const { id } = await asked(running)
    vi.spyOn(running.senders, 'of').mockReturnValue({ reason: 'unreadable' })
    await running.answer(id)
    await vi.waitFor(() => expect(running.holds.of(id)).toBe('unread'))
    expect(woke(running)).toEqual([])
  })
})

it('zählt eine Antwort am Rechner nicht, bleibt auch kein Vermerk', async () => {
  const running = await app()
  const { sessionId, id } = await asked(running)
  const answers = answersFromComputer(running.controller, running.senders)
  expect(answers.submit(interactionIdFrom(id)!, { eventId: 'falsch', kind: 'answer' })).toHaveProperty('reason')
  expect(running.senders.of(sessionId, 'falsch')).toEqual({ reason: 'unknown' })
})

it('bricht der Lauf ab, nachdem der Agent sie abholte, erfährt es der Nutzer', async () => {
  const running = await app()
  const { sessionId, id } = await asked(running)
  await running.answer(id)
  await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  await running.fetch(sessionId, id, false)
  await running.provider.interrupt({ sessionId, runId: woke(running)[0]!.input.runId })
  await vi.waitFor(() => expect(running.holds.of(id)).toBe('unconfirmed'))
  expect(woke(running)).toHaveLength(1)
})

it('in einem archivierten Chat wartet sie, bis er zurück ist', async () => {
  const running = await app()
  const { sessionId, id } = await asked(running)
  const found = running.sessions.find(root, sessionId)
  if ('value' in found) await found.value.close()
  expect(running.sessions.archive(root, sessionId)).toEqual({ value: true })
  await running.answer(id)
  await vi.waitFor(() => expect(running.holds.of(id)).toBe('archived'))
  expect(woke(running)).toEqual([])
  expect(running.sessions.unarchive(root, sessionId)).toEqual({ value: true })
  await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
})
