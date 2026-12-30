/**
 * Eine Antwort bringt den Agenten von selbst weiter (remote-control/432): die echte Erweiterung über ihrem Speicher, echte
 * Chats und Geräte; nur der Anbieter ist eine Attrappe, und die Uhr stellt der Test.
 */
import * as v from 'valibot'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonAnswerSenders } from '@src/main/adapters/app-data/answer-senders'
import { answerDelivery } from '@src/main/device-sessions'
import { answersFromComputer, createAnswerHolds, createStoredController } from '@src/main/interaction-mcp'
import { agentQuestionsOf } from '@src/main/ipc/plugins/interactions/agent-questions'
import type { SessionId } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import type { AnswerHold } from '@src/shared/interactions/answer-hold'
import { eventIdFrom, interactionIdFrom } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import type { RemoteAnswer } from '@src/shared/remote/question'
import type { NativeStart } from '@src/shared/sessions/native-provider'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryInteractionStore } from '@tests/fakes/interaction-store'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { deviceStock } from '@tests/support/device-stock'
import { directDevice } from '@tests/unit/main/adapters/remote-control/paired-device'
import { root, shareable, startable } from '@tests/unit/main/remote-control/computer'

const content = {
  type: 'choice',
  question: 'Welche Farbe?',
  options: [
    { id: 'rot', label: 'Rot' },
    { id: 'blau', label: 'Blau' }
  ]
}
const NOW = Date.parse('2026-12-29T10:00:00Z')
const stops: (() => void)[] = []
afterEach(() => stops.splice(0).forEach((stop) => stop()))

/** Was einen Neustart überdauert. */
const disk = () => ({
  data: nativeAppData(),
  senders: memoryAppData().appData,
  store: memoryInteractionStore(() => NOW).store,
  stock: deviceStock()
})
type Disk = ReturnType<typeof disk>

/** Minimap läuft, ein Projekt ist offen; `finish` beendet den Lauf, der gerade arbeitet. */
async function app(place: Disk = disk(), { name = 'fake', isShared = false } = {}) {
  const runs: { input: NativeStart; finish: (text: string) => void }[] = []
  const provider = fakeNativeProvider('wait', name, (input, finish) => void runs.push({ input, finish }))
  provider.capabilities = async () => ({ value: startable })
  const state = { isEnabled: true, open: [root] }
  const heard = new Set<(event: CoreEvent) => void>()
  const publish = (event: string) => heard.forEach((hear) => hear({ name: event } as CoreEvent))
  const changed = () => publish('interactions.changed')
  const holds = createAnswerHolds(changed)
  let made = 0
  const controller = createStoredController(
    {
      now: () => NOW,
      newId: () => interactionIdFrom(`frage-${++made}`)!,
      newEventId: () => eventIdFrom(`e-${++made}`)!
    },
    place.store
  )
  controller.onChange(changed)
  const senders = jsonAnswerSenders(place.senders)
  const questionsOver = (over: typeof controller) =>
    agentQuestionsOf({ controller: over, now: () => NOW, enabled: () => state.isEnabled, holds })
  const questions = questionsOver(controller)
  /** Wie im Fenster: Vor der Antwort steht fest, dass sie vom Rechner kam. */
  const atComputer = questionsOver(answersFromComputer(controller, senders))
  const parts = shareable({
    ...{ provider, data: place.data, stock: place.stock },
    sources: {
      agentQuestions: () => questions,
      answerSenders: senders,
      openEnvironments: () => state.open,
      events: {
        every: (hear) => (heard.add(hear), () => void heard.delete(hear)),
        since: async () => ({ reason: 'expired' }),
        accepts: () => true
      }
    }
  })
  let time = NOW
  const later: { at: number; go: () => void }[] = []
  const clock = {
    now: () => time,
    // Kurzes Sammeln kostet im Test nichts; auf alles Längere wartet er ausdrücklich.
    wait: (ms: number) =>
      ms < 1000 ? Promise.resolve() : new Promise<void>((go) => void later.push({ at: time + ms, go }))
  }
  const pass = (ms: number) => {
    time += ms
    for (const one of later.splice(0)) {
      if (one.at <= time) one.go()
      else later.push(one)
    }
  }
  await place.stock.devices.start()
  if (isShared) await parts.shares.change({ enabled: true })
  const share = { ...parts.answers }
  const delivering = answerDelivery({ ...parts, sources: { ...parts.sources, clock }, gate: undefined, share })
  const stop = () => delivering.dispose()
  stops.push(stop)

  const call = (session: SessionId, tool: string, input: object) =>
    controller.call(
      { environmentId: root, principal: 'claude', sessionId: session, runId: 'lauf' },
      v.parse(interactionRequestSchema, { tool, input }),
      new AbortController().signal
    )
  let keys = 0
  /** Der Agent fragt; die Kennung der Frage. */
  async function ask(session: SessionId) {
    const reply = await call(session, 'create_interaction', { requestKey: `k${++keys}`, content })
    if (!('value' in reply)) throw Error(JSON.stringify(reply))
    return (reply.value as { interactionId: string }).interactionId
  }
  /** Am Rechner beantwortet. */
  const answer = (id: string, eventId = `antwort-${id}`, from = atComputer) =>
    from.answer({
      ...{ root, id },
      answer: { action: 'option', version: 1, eventId: eventIdFrom(eventId)!, optionId: 'blau' }
    })
  /** Der Agent holt die Antwort ab und bestätigt sie. */
  const fetch = (session: SessionId, id: string, isConfirmed = true) =>
    call(session, 'get_response', { interactionId: id, afterSequence: 0, ...(isConfirmed && { ackThrough: 1 }) })
  const settled = async () => {
    for (let i = 0; i < 40; i++) await new Promise((done) => setImmediate(done))
  }
  /** Eine Antwort aus der Zeit, als niemand ihre Herkunft vermerkte. */
  const answerAsBefore = (id: string) => answer(id, `alt-${id}`, questions)
  const own = { ...{ provider, runs, state, controller, holds, senders }, ...{ ask, answer, answerAsBefore, fetch } }
  return { ...parts, ...own, ...{ publish, pass, stop, settled } }
}
type App = Awaited<ReturnType<typeof app>>

/** Der erste Lauf des Chats fragte und ist zu Ende: Niemand wartet mehr auf die Antwort. */
async function asked(running: App) {
  const { sessionId, start } = await running.open('Los')
  await start()
  const id = await running.ask(sessionId)
  running.runs[0]!.finish('Ich habe gefragt.')
  await running.settled()
  return { sessionId, id }
}
const woke = ({ runs }: App) => runs.slice(1)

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

describe('Vom Handy beantwortet', () => {
  async function answered(place: Disk = disk()) {
    const running = await app(place, { isShared: true })
    const { sessionId, start } = await running.open('Los')
    await start()
    const id = await running.ask(sessionId)
    const chat = await directDevice(running.host.mock.calls[0]![0], place.stock)
    const row = (await chat.list()).find(({ kind }) => kind === 'native')!
    const reply = await chat.answer({
      ...{ session: row.id, question: id },
      answer: { version: 1, eventId: eventIdFrom('handy')!, action: 'option', optionId: 'blau' }
    } as RemoteAnswer)
    expect(reply).toMatchObject({ taken: true })
    const device = place.stock.devices.list()[0]!.id
    const rights = (control: boolean, more = true) => place.stock.devices.setRights(device, { control, start: more })
    const finish = async () => {
      running.runs[0]!.finish('Ich habe gefragt.')
      await running.settled()
    }
    return { ...running, running, id, device, rights, finish }
  }

  it('geht der Chat ebenso von selbst weiter', async () => {
    const { running, finish } = await answered()
    await finish()
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })

  it('löst ein Gerät ohne das Recht nichts mehr aus; bekommt es das Recht zurück, geht sie hinaus', async () => {
    const { running, id, rights, finish } = await answered()
    await rights(false)
    await finish()
    await vi.waitFor(() => expect(running.holds.of(id)).toBe('right'))
    expect(woke(running)).toEqual([])
    await rights(true)
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })

  it('löst ein entferntes Gerät nichts mehr aus, auch nicht nach einem Neustart', async () => {
    const place = disk()
    const { running, device, stop } = await answered(place)
    stop()
    running.runs[0]!.finish('Ich habe gefragt.')
    await running.settled()
    await place.stock.devices.revoke(device)
    const after = await app(place, { isShared: true })
    await vi.waitFor(() => expect(after.holds.of('frage-1')).toBe('right'))
    expect(after.runs).toEqual([])
  })

  it.each([
    ['die Aufträge', (place: Disk) => vi.spyOn(place.store, 'pending').mockReturnValue({ reason: 'unavailable' })],
    ['die Herkunft', (place: Disk) => vi.spyOn(place.senders, 'read').mockReturnValue({ ok: false, reason: 'io' })]
  ])('lassen sich %s nicht lesen, löst ein entferntes Gerät auch danach nichts aus', async (_name, unreadable) => {
    const place = disk()
    const { running, device, stop } = await answered(place)
    stop()
    running.runs[0]!.finish('Ich habe gefragt.')
    await running.settled()
    await place.stock.devices.revoke(device)
    const broken = unreadable(place)
    const after = await app(place, { isShared: true })
    await after.settled()
    expect(after.runs).toEqual([])
    broken.mockRestore()
    after.publish('interactions.changed')
    await vi.waitFor(() => expect(after.holds.of('frage-1')).toBe('right'))
    expect(after.runs).toEqual([])
  })

  it('gilt sie nach einer kaputten Datei nicht als vom Rechner', async () => {
    const place = disk()
    const { running, device, stop } = await answered(place)
    stop()
    running.runs[0]!.finish('Ich habe gefragt.')
    await running.settled()
    await place.stock.devices.revoke(device)
    vi.spyOn(place.senders, 'read').mockReturnValue({ ok: false, reason: 'corrupt' })
    const after = await app(place, { isShared: true })
    await vi.waitFor(() => expect(after.holds.of('frage-1')).toBe('unread'))
    expect(after.runs).toEqual([])
  })

  it('wartet sie, solange Remote Control aus ist', async () => {
    const { running, id, finish } = await answered()
    await running.shares.change({ enabled: false })
    await finish()
    await vi.waitFor(() => expect(running.holds.of(id)).toBe('paused'))
    expect(woke(running)).toEqual([])
    await running.shares.change({ enabled: true })
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })
})
