/** Eine Verweisablehnung in einem Fenster darf aus dem anderen nicht von selbst hinausgehen. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, assert, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { parse } from 'valibot'
import { editedId, manualStart, replacedByPause } from '@src/shared/sessions/native-queue-ids'
import { runId as runIdSchema } from '@src/shared/sessions/native-values'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { native } from '@src/shared/contract/native'
import { workContexts } from '@src/shared/contract/work-contexts'
import { applyNativeEvent } from '@src/shared/sessions/native-session'
import { deferred } from '@tests/support/deferred'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { attached, id, link } from './native-chat-context-world'
import { editQueued, heldStart, paused, props, started, task } from './native-chat-late-start-world'
import { files, refusal, refuseWithPause, replyQuote, withBase } from './native-chat-reference-refusal'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

const short = task('Lies das Projektziel', 'one')
const long = { ...task('Prüfe alle Notizen', 'two'), quote: replyQuote.text, references: files }

async function pendingLong(first: 'short' | 'long') {
  const items = first === 'short' ? [short, long] : [long, short]
  const chat = await heldStart({ items })
  const { wrapper, api, start } = chat
  const other = mountWithApp(NativeChat, { props, api })
  await withBase(chat, other.pinia)
  paused(
    other.wrapper,
    items.map((row) => row.text)
  )

  if (first === 'short') await wrapper.get('section.queue .down').trigger('click')
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      commandId: long.id,
      prompt: long.text,
      references: [...long.references, { kind: 'quote', text: long.quote }],
      workContext: { id, ...attached }
    })
  )
  return { ...chat, other: other.wrapper, otherPinia: other.pinia }
}

async function refusedAheadOfShort() {
  const chat = await pendingLong('short')
  const { reply, server, wrapper } = chat
  reply.resolve(refusal)
  await vi.advanceTimersByTimeAsync(180)
  const saved = { ...long, id: server.saved.items[0]!.id }
  expect(manualStart(saved.id)).toBe(true)
  expect(server.saved.items).toEqual([saved, short])
  wrapper.unmount()
  return { ...chat, saved }
}

async function completeShort({ api, server, start }: Awaited<ReturnType<typeof heldStart>>, view: VueWrapper) {
  const accepted = started(short.id, short.text)
  const { sessionId, runId } = accepted.snapshot
  api.answer(native.start, () => ({ value: accepted }))
  api.workContexts.sessions.mockResolvedValue({
    value: {
      links: [{ ...link, attached: undefined }],
      uses: [
        { session: sessionId, contextId: id, revision: attached.revision, commandId: short.id, at: 2, outcome: 'sent' }
      ]
    }
  })
  await view.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ commandId: short.id, workContext: { id, ...attached } })
  )
  server.state = accepted
  api.answer(native.start, () => ({ reason: 'busy' }))
  // Der erste Auftrag ist fertig, bevor die 180 ms für die Sicherung abgelaufen sind.
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
}

it('gleicht eine ältere Warteschlange vor dem automatischen Start mit dem anderen Fenster ab', async () => {
  const chat = await refusedAheadOfShort()
  const { other, server, saved } = chat
  await completeShort(chat, other)
  expect(server.saved.items[0]).toEqual(saved)
  expect(other.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
})

it.each(['offen', 'geschlossen'])(
  'hält den abgelehnten Auftrag auch neben dem fremden Entwurf an (erstes Fenster %s)',
  async (state) => {
    const chat = await pendingLong('long')
    const { other, wrapper, server } = chat
    await other.get('section.queue .down').trigger('click')
    const field = other.get<HTMLTextAreaElement>('form textarea')
    expect(field.element.value).toBe('')
    await field.setValue('Entwurf B')
    await vi.advanceTimersByTimeAsync(180)
    expect(server.saved.text).toBe('Entwurf B')
    expect(server.saved.items).toEqual([short, long])

    if (state === 'geschlossen') wrapper.unmount()
    const pause = await refuseWithPause(chat)
    expect(manualStart(pause.id)).toBe(true)
    expect(field.element.value).toBe('Entwurf B')
    expect(server.saved.items).toEqual([short, { ...long, id: pause.id }])
    expect(server.saved.text).toBe('Entwurf B')
    // Eine offene Entwurfswahl im ersten Fenster bleibt unbeantwortet.
    await completeShort(chat, other)
    expect(field.element.value).toBe('Entwurf B')
    expect(server.saved.text).toBe('Entwurf B')
    const waiting = server.saved.items.filter((row) => row.text === long.text)
    expect(waiting).toEqual([{ ...long, id: expect.any(String) }])
    expect(manualStart(waiting[0]!.id)).toBe(true)
  }
)

it.each(['stored', 'local'])(
  'wartet nach der Bearbeitung im älteren Fenster auch bei Kaltstart auf den eigenen Klick (Wahl %s)',
  async (choice) => {
    const chat = await refusedAheadOfShort()
    const { other, api, server, saved, start } = chat
    const text = 'Vergleiche alle Notizen'
    await other.get('section.queue li:last-child .edit').trigger('click')
    await other.get('section.queue textarea').setValue(text)
    await other.get('section.queue .apply').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(server.saved.items).toEqual([saved, short])
    await other.get(`.queue .${choice}`).trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(other.find('.queue .stored').exists()).toBe(false)
    if (choice === 'stored') await other.get('section.queue .down').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    const edited = { ...long, text, id: server.saved.items[1]!.id }
    expect(server.saved.items).toEqual([short, edited])
    other.unmount()

    const reopened = mountWithApp(NativeChat, { props, api })
    await useWorkContextSessionsStore(reopened.pinia).load()
    await flushPromises()
    paused(reopened.wrapper, [short.text, text])
    expect(start).toHaveBeenCalledOnce()
    await completeShort(chat, reopened.wrapper)
    paused(reopened.wrapper, [text])
    expect(server.saved.items).toEqual([edited])
    expect(manualStart(edited.id)).toBe(true)
  }
)

function acceptStarts({ api, server }: Awaited<ReturnType<typeof heldStart>>) {
  const starts: string[] = []
  api.answer(native.start, ({ commandId, prompt, references }) => {
    const { snapshot, history } = server.state
    if (history.some((turn) => turn.commandId === commandId)) return { value: server.state }
    if (snapshot.phase !== 'free' || replacedByPause(server.saved, commandId, history)) return { reason: 'busy' }
    starts.push(commandId)
    const turn = started(commandId, prompt, references).history[0]!
    const runId = parse(runIdSchema, `run-${snapshot.sequence}`)
    const event = { ...turn.events[0]!, sequence: snapshot.sequence + 1, runId }
    const next = applyNativeEvent(snapshot, event)
    assert(!('reason' in next))
    server.state = { snapshot: next, history: [...history, { ...turn, events: [event] }] }
    return { value: server.state }
  })
  return starts
}

async function detachBase({ api, start }: Awaited<ReturnType<typeof heldStart>>, view: VueWrapper) {
  const { sessionId } = props
  api.answer(workContexts.detachSession, () => {
    api.workContexts.sessions.mockResolvedValue({
      value: { links: [{ ...link, role: 'none', attached: undefined }], uses: [] }
    })
    return { value: true }
  })
  await view.get('.native-work-context .attachment .remove').trigger('click')
  await flushPromises()
  expect(api.workContexts.detachSession).toHaveBeenCalledExactlyOnceWith({ session: sessionId })
  expect(view.find('.native-work-context .attachment').exists()).toBe(false)
  expect(start).toHaveBeenCalledOnce()
}

function completeLong(server: Awaited<ReturnType<typeof heldStart>>['server']) {
  const { sessionId } = props
  const sent = server.state.history[0]!
  const snapshot = server.state.snapshot
  assert(snapshot.phase === 'active')
  const completion = { kind: 'completed' as const, sessionId, runId: snapshot.runId, sequence: snapshot.sequence + 1 }
  const finished = applyNativeEvent(snapshot, completion)
  assert(!('reason' in finished))
  server.state = { snapshot: finished, history: [{ ...sent, events: [...sent.events, completion] }] }
}

it('bietet den nach Abwahl des Grundkontexts gesendeten Auftrag nach dem Kaltstart nicht erneut an', async () => {
  const chat = await pendingLong('long')
  const { wrapper, other, api, server, start } = chat
  const { sessionId } = props
  wrapper.unmount()
  const pause = await refuseWithPause(chat)
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  expect(manualStart(pause.id)).toBe(true)
  expect(server.saved.items).toEqual([{ ...long, id: pause.id }, short])

  await detachBase(chat, other)

  acceptStarts(chat)
  await other.get('.queue .next').trigger('click')
  await flushPromises()
  // B kennt noch die alte Zeile. Der Kern weist diesen Versuch vor dem Anbieterstart ab.
  expect(start).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenLastCalledWith({
    sessionId,
    commandId: long.id,
    prompt: long.text,
    options: long.options,
    references: [...files, replyQuote]
  })
  await expect(start.mock.results[1]!.value).resolves.toStrictEqual({ reason: 'busy' })
  expect(server.state.history).toEqual([])
  await other.get('.queue .stored').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
  await other.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(3)
  const sent = server.state.history[0]!
  expect(sent.commandId).toBe(pause.id)
  expect(server.state.history).toHaveLength(1)
  expect(start).toHaveBeenLastCalledWith({
    sessionId,
    commandId: sent.commandId,
    prompt: long.text,
    options: long.options,
    references: [...files, replyQuote]
  })

  await vi.advanceTimersByTimeAsync(180)
  other.unmount()
  await flushPromises()
  // Der Anbieter läuft ohne offenes Fenster zu Ende. Nur der Verlauf wird fortgeschrieben.
  completeLong(server)

  const reopened = mountWithApp(NativeChat, { props, api })
  await useWorkContextSessionsStore(reopened.pinia).load()
  await vi.advanceTimersByTimeAsync(180)
  await flushPromises()
  expect(reopened.wrapper.get('.transcript').text()).toContain(long.text)
  expect(start).toHaveBeenCalledTimes(3)

  const waiting = reopened.wrapper.findAll('section.queue li p').map((row) => row.text())
  expect.soft(waiting).toEqual([short.text])
  expect.soft(reopened.wrapper.find('.queue-recovery').exists()).toBe(false)
  expect(reopened.wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
  if (waiting[0] === long.text) {
    await reopened.wrapper.get('.queue .next').trigger('click')
    await flushPromises()
  }
  expect.soft(start).toHaveBeenCalledTimes(3)
  expect(server.state.history.map(({ commandId, prompt }) => ({ commandId, prompt }))).toEqual([
    { commandId: sent.commandId, prompt: long.text }
  ])
})

async function refusedWhileDisconnected() {
  const chat = await pendingLong('long')
  const { wrapper, api, server } = chat
  const { sessionId } = props
  // B kennt die ursprüngliche Warteschlange und verpasst Ablehnung und Versand in A.
  api.emitFor('native.resynced', sessionId, { sessionId, disconnected: true })
  const pause = await refuseWithPause(chat)
  expect(manualStart(pause.id)).toBe(true)
  expect(server.saved.items).toEqual([{ ...long, id: pause.id }, short])

  await detachBase(chat, wrapper)
  const starts = acceptStarts(chat)
  return { ...chat, pause, starts }
}

async function reconnectAfterLong(
  { wrapper, other, otherPinia, server }: Awaited<ReturnType<typeof pendingLong>>,
  choice: 'local' | 'stored'
) {
  wrapper.unmount()
  await flushPromises()
  expect(server.state.history).toHaveLength(1)
  completeLong(server)

  await useWorkContextSessionsStore(otherPinia).load()
  await other.get('.notice[role="alert"] button').trigger('click')
  await flushPromises()
  expect(other.get('.transcript').text()).toContain(long.text)
  expect(other.find('.native-work-context .attachment').exists()).toBe(false)
  const next = other.get<HTMLButtonElement>('.queue .next')
  expect(next.element.disabled).toBe(true)
  await next.trigger('click')
  await flushPromises()
  expect(server.state.history).toHaveLength(1)
  await other.get(`.queue .${choice}`).trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(other.find('.queue .stored').exists()).toBe(false)
  paused(other, [short.text])
  expect(other.get<HTMLButtonElement>('.queue .next').element.disabled).toBe(false)
  other.unmount()
  await flushPromises()
}

function expectLongSentOnce(
  { starts, server }: Awaited<ReturnType<typeof refusedWhileDisconnected>>,
  commandId: string
) {
  expect.soft(starts).toEqual([commandId])
  expect
    .soft(server.state.history.map(({ commandId, prompt }) => ({ commandId, prompt })))
    .toEqual([{ commandId, prompt: long.text }])
  expect(server.saved.items).toEqual([short])
}

it('sendet die alte Zeile nach dem Wiederverbinden nicht noch einmal, wenn die angehaltene Fassung schon erledigt ist', async () => {
  const chat = await refusedWhileDisconnected()
  const { wrapper, server, start, pause } = chat
  const { sessionId } = props
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenLastCalledWith({
    sessionId,
    commandId: pause.id,
    prompt: long.text,
    options: long.options,
    references: [...files, replyQuote]
  })
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([short])
  await reconnectAfterLong(chat, 'stored')
  expectLongSentOnce(chat, pause.id)
})

async function takeLong(wrapper: VueWrapper, server: Awaited<ReturnType<typeof heldStart>>['server']) {
  const recover = wrapper.get<HTMLButtonElement>('section.queue li:first-child .recover')
  expect(recover.text()).toBe('In den Entwurf übernehmen')
  expect(recover.element.disabled).toBe(false)
  await recover.trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(long.text)
  expect(server.saved).toMatchObject({
    text: long.text,
    quote: long.quote,
    references: long.references,
    items: [short]
  })
}

it('sendet die alte Zeile nach Versand des übernommenen Entwurfs nicht noch einmal', async () => {
  const chat = await refusedWhileDisconnected()
  const { wrapper, start, server, pause } = chat
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  expect(field.element.value).toBe('')
  await takeLong(wrapper, server)
  expect(start).toHaveBeenCalledOnce()

  const send = wrapper.get<HTMLButtonElement>('form .send')
  expect(send.element.disabled).toBe(false)
  expect(send.element.type).toBe('submit')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  const { commandId } = start.mock.calls[1]![0]
  expect(commandId).not.toBe(long.id)
  expect(commandId).not.toBe(pause.id)
  expect(start).toHaveBeenLastCalledWith({
    sessionId: props.sessionId,
    commandId,
    prompt: long.text,
    options: long.options,
    references: [...files, replyQuote]
  })
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.items).toEqual([short])
  await reconnectAfterLong(chat, 'local')
  expectLongSentOnce(chat, commandId)
})

it('erhält bei der lokalen Wahl die neue Eingabe und lässt den entfernten Auftrag fort', async () => {
  const { wrapper, api, server, start } = await heldStart({ items: [long, short] })
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  await field.setValue('Nächste Frage')
  server.saved = { ...server.saved, text: 'Andere Eingabe', revision: 'r2', items: [short] }
  const { sessionId } = props
  api.emitFor('native.resynced', sessionId, { sessionId, reload: true })
  await flushPromises()
  await wrapper.get('.queue .local').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(field.element.value).toBe('Nächste Frage')
  expect(server.saved).toMatchObject({ text: 'Nächste Frage', items: [short] })
  paused(wrapper, [short.text])
  expect(start).not.toHaveBeenCalled()
})

it('bietet nach einer eigenen Sicherung keine veraltete Warteschlange zur Wahl an', async () => {
  const { wrapper, api, server, start } = await heldStart({ items: [long, short] })
  const original = structuredClone(server.saved)
  const reading = deferred<void>()
  api.answer(native.snapshot, async () => {
    await reading.promise
    return { value: { ...server.state, draft: original } }
  })
  const { sessionId } = props
  const calls = api.native.snapshot.mock.calls.length
  api.emitFor('native.resynced', sessionId, { sessionId, reload: true })
  await flushPromises()
  expect(api.native.snapshot).toHaveBeenCalledTimes(calls + 1)
  try {
    await editQueued(wrapper, 'Prüfe nur die Fußnoten')
    await vi.advanceTimersByTimeAsync(180)
    expect(server.saved.revision).not.toBe(original.revision)
    expect(server.saved.items[0]?.id).not.toBe(long.id)
  } finally {
    reading.resolve()
  }
  await flushPromises()
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  paused(wrapper, ['Prüfe nur die Fußnoten', short.text])
  expect(start).not.toHaveBeenCalled()
})

it('holt bei späterer Wahl des gespeicherten Entwurfs keinen inzwischen gesendeten Auftrag zurück', async () => {
  const row = { ...long, id: editedId(long.id, true) }
  const chat = await heldStart({ items: [row, short] })
  const { wrapper, api, server, start } = chat
  const { sessionId } = props
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  paused(wrapper, [long.text, short.text])

  // Ein Preload behält je Session nur das letzte Abo. Die zweite Ansicht
  // bekommt für ihre Statusmeldungen eine eigene Verbindung.
  api.native.onResynced.mockImplementation(createFakeApi().native.onResynced)
  const other = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await takeLong(other, server)
  const taken = server.saved.revision
  other.unmount()
  await flushPromises()
  expect(api.listeners('native.resynced')).toBe(1)
  api.emitFor('native.resynced', sessionId, { sessionId, reload: true })
  await flushPromises()
  expect(wrapper.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
  expect(field.element.value).toBe('')

  const starts = acceptStarts(chat)
  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  expect(reopened.get<HTMLButtonElement>('form .send').element.disabled).toBe(false)
  await reopened.get('form').trigger('submit')
  await vi.advanceTimersByTimeAsync(180)
  expect(starts).toHaveLength(1)
  expect(starts[0]).not.toBe(row.id)
  expect(server.saved.revision).not.toBe(taken)
  expect(server.saved).toMatchObject({ text: '', quote: '', references: [], items: [short] })
  reopened.unmount()
  await flushPromises()
  completeLong(server)
  api.emitFor('native.resynced', sessionId, { sessionId, reload: true })
  await flushPromises()
  expect(wrapper.get('.transcript').text()).toContain(long.text)

  await wrapper.get('.queue .stored').trigger('click')
  expect.soft(field.element.value).toBe('')
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(field.element.value).toBe('')
  expect.soft(wrapper.find('.queue .stored').exists()).toBe(false)
  expect.soft(wrapper.find('.queue-recovery').exists()).toBe(false)
  expect.soft(server.saved).toMatchObject({ text: '', quote: '', references: [], items: [short] })
  expect(start).toHaveBeenCalledOnce()
  paused(wrapper, [short.text])

  const next = wrapper.get<HTMLButtonElement>('.queue .next')
  expect(next.element.disabled).toBe(false)
  await next.trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenLastCalledWith(expect.objectContaining({ commandId: short.id, prompt: short.text }))
  expect(field.element.value).toBe('')
  expect(wrapper.find('section.queue li').exists()).toBe(false)
})
