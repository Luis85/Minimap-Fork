/** Späte Antworten auf einen Start nach Entwurfswahl oder erneutem Öffnen desselben Chats. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, assert, expect, it, onTestFinished, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { native } from '@src/shared/contract/native'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { applyNativeEvent } from '@src/shared/sessions/native-session'
import { deferred } from '@tests/support/deferred'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial, running } from './native-chat-context-world'
import {
  editQueued,
  expectFreshItem,
  heldStart,
  paused,
  props,
  refusedStart,
  savedEditAfterStart,
  started,
  task
} from './native-chat-late-start-world'

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

it.each([
  { text: 'Später', quote: 'Zitat' },
  { text: 'Los', quote: 'Anderes Zitat' }
])('behält nach später Bestätigung den gewählten Entwurf „$text“ mit „$quote“', async (incoming) => {
  const { wrapper, conflict, reply, start, server } = await heldStart({ quote: 'Zitat' })
  const field = wrapper.get<HTMLTextAreaElement>('form textarea')
  await field.setValue('Los')
  await field.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  const references = [{ kind: 'quote' as const, text: 'Zitat' }]
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ prompt: 'Los', references }))
  await conflict(incoming)
  await wrapper.get('.queue .stored').trigger('click')
  function expectChosen() {
    expect(field.element.value).toBe(incoming.text)
    expect(wrapper.get('form .quote span').text()).toBe(incoming.quote)
  }
  expectChosen()
  reply.resolve({ value: started(start.mock.calls[0]![0].commandId, 'Los', references) })
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(server.saved).toMatchObject(incoming)
  expect(start).toHaveBeenCalledOnce()
  expectChosen()
})

it('lässt B nach erneutem Öffnen und der späten Bestätigung von A pausiert', async () => {
  const { wrapper, pinia, api, start, server, reply } = await heldStart({ items: [task('A'), task('B')] })
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'A', prompt: 'A' }))
  wrapper.unmount()
  const accepted = started('A', 'A')
  server.state = accepted
  const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
  await flushPromises()
  expect(reopened.findAll('section.queue li p').map((row) => row.text())).toEqual(['B'])
  reply.resolve({ value: accepted })
  await flushPromises()
  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
  paused(reopened, ['B'])
})

it.each([
  { here: true, prompt: 'Vorher', stored: false },
  { here: false, prompt: 'Vorher', stored: true },
  { here: true, prompt: 'Dritte Fassung', stored: true },
  { here: true, prompt: 'Dritte Fassung', stored: false }
])(
  'bewahrt die geänderte Fassung eines unter derselben Kennung gestarteten Auftrags (hier $here, Verlauf $prompt, gespeichert $stored)',
  async ({ here, prompt, stored }) => {
    const old = task('Vorher', 'x')
    const changed = task('Nachher', 'x')
    const { wrapper, start, server, reply, conflict } = await heldStart({ items: [old] })
    const accepted = started('x', prompt)
    if (here) {
      await wrapper.get('section.queue .edit').trigger('click')
      await wrapper.get('section.queue textarea').setValue('Nachher')
      await wrapper.get('section.queue .apply').trigger('click')
    } else {
      await wrapper.get('.queue .next').trigger('click')
      await flushPromises()
      expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'x', prompt: 'Vorher' }))
      reply.resolve({ value: accepted })
      await flushPromises()
    }
    server.state = accepted
    await conflict({ text: 'Fremder Entwurf', items: here ? [] : [changed] })
    expect.soft(wrapper.get('.queue [role="alert"]').text()).toContain('Nachher')
    await wrapper.get(stored ? '.queue .stored' : '.queue .local').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect.soft(server.saved.items).toHaveLength(1)
    paused(wrapper, ['Nachher'])
    expect(server.saved.items).toEqual([{ ...changed, id: expect.any(String) }])
    expect(server.saved.items[0]?.id).not.toBe('x')
    expect(start).toHaveBeenCalledTimes(here ? 0 : 1)
  }
)

it.each([
  { early: true, conflict: false },
  { early: false, conflict: false },
  { early: true, conflict: true },
  { early: false, conflict: true }
])(
  'bewahrt die belegte Ablehnung beim erneuten Öffnen (frühe Antwort $early, Konflikt $conflict)',
  async ({ early, conflict }) => {
    const items = [task('A'), task('B')]
    const { wrapper, pinia, api, start, server, reply } = await heldStart({ items, text: conflict ? 'Lokal' : '' })
    await wrapper.get('.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'A' }))
    wrapper.unmount()
    if (conflict) server.saved = { ...server.saved, text: 'Extern', revision: 'r2' }
    const pending = deferred<void>()
    onTestFinished(() => pending.resolve())
    api.answer(native.snapshot, async () => {
      await pending.promise
      return { value: { ...initial, history: [{ commandId: 'A', prompt: 'A', events: [] }], draft: server.saved } }
    })
    const reopened = mountWithApp(NativeChat, { props, api, pinia }).wrapper
    await flushPromises()
    const refused = () => reply.resolve({ reason: 'permission-required', refusedCommandId: 'A' })
    if (early) refused()
    else pending.resolve()
    await flushPromises()
    if (early) pending.resolve()
    else refused()
    await flushPromises()
    if (conflict) {
      await reopened.get('.queue .stored').trigger('click')
      expect(reopened.get<HTMLTextAreaElement>('form textarea').element.value).toBe('Extern')
    }
    await vi.advanceTimersByTimeAsync(180)
    paused(reopened, ['A', 'B'])
    expect(server.saved.items).toEqual(items)
    expect(start).toHaveBeenCalledOnce()
  }
)

it('führt einen wiederholten Auftrag bei der Entwurfswahl nicht doppelt ein', async () => {
  const row = task('Einmal', 'x')
  const { wrapper, start, api, server } = await heldStart({ items: [row] })
  start.mockResolvedValueOnce({ reason: 'busy' }).mockResolvedValueOnce({ reason: 'busy' })
  for (const count of [1, 2]) {
    await wrapper.get('.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledTimes(count)
  }
  const id = start.mock.calls[1]![0].commandId
  expect(id).not.toBe('x')
  // Die Wiederholung ist bereits vor dem zweiten Start dauerhaft gesichert.
  // Ein anderer Bearbeiter bringt danach noch seine alte Warteschlange mit.
  const { saveDraft } = api.native
  expect(saveDraft).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ previous: 'r1' }))
  const previous = server.saved.revision
  expect(previous).not.toBe('r1')
  expect(server.saved.items).toEqual([{ ...row, id }])
  server.saved = { ...server.saved, revision: 'r2', text: 'Fremder Text', items: [row] }
  await wrapper.get('form textarea').setValue('Hier weitergeschrieben')
  await vi.advanceTimersByTimeAsync(180)
  expect(saveDraft).toHaveBeenCalledTimes(2)
  expect(saveDraft).toHaveBeenLastCalledWith(expect.objectContaining({ previous }))
  expect(wrapper.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
  await wrapper.get('.queue .stored').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect.soft(server.saved.items).toEqual([{ ...row, id }])
  expect.soft(wrapper.findAll('section.queue li')).toHaveLength(1)
  expect(start).toHaveBeenCalledTimes(2)
  start.mockImplementationOnce(async ({ commandId }) => ({ value: started(commandId, row.text) }))
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  const { sessionId } = props
  const active = running.snapshot
  assert(active.phase === 'active')
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId: active.runId, sequence: 2 })
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(3)
})

type FollowUpChat = Awaited<ReturnType<typeof heldStart>>
type FollowUpProof = 'passend' | 'andere Kennung' | 'ohne' | 'bearbeitet'

function resolveFollowUpStart(
  reply: FollowUpChat['reply'],
  reason: 'permission-required' | 'storage' | 'unclear',
  proof: FollowUpProof,
  commandId: string
) {
  if (proof === 'ohne' || proof === 'bearbeitet') reply.resolve({ reason })
  else reply.resolve({ reason, refusedCommandId: proof === 'passend' ? commandId : 'anderer' })
}

function expectOpenFollowUps(
  { wrapper, start, server }: FollowUpChat,
  proof: FollowUpProof,
  foreign: ReturnType<typeof task>[],
  commandId: string
) {
  const expected = proof === 'passend' ? [...foreign, task('A', commandId)] : foreign
  if (proof === 'bearbeitet') {
    expected.push(task('Neuer Folgeauftrag', expect.any(String)))
    expect(server.saved.items[2]?.id).not.toBe(commandId)
  }
  expect(wrapper.find('.queue .stored').exists()).toBe(false)
  expect(start).toHaveBeenCalledOnce()
  expect.soft(server.saved.items).toEqual(expected)
  paused(
    wrapper,
    expected.map((item) => item.text)
  )
}

it.each([
  { reason: 'permission-required', proof: 'passend', stored: true },
  { reason: 'permission-required', proof: 'passend', stored: false },
  { reason: 'permission-required', proof: 'andere Kennung', stored: true },
  { reason: 'storage', proof: 'ohne', stored: true },
  { reason: 'unclear', proof: 'ohne', stored: true },
  { reason: 'unclear', proof: 'bearbeitet', stored: false },
  { reason: 'unclear', proof: 'bearbeitet', stored: true }
] as const)(
  'bewahrt nur offene Aufträge nach $reason (Beleg $proof, gespeichert $stored)',
  async ({ reason, proof, stored }) => {
    const first = started('vorher', 'Vorher')
    const chat = await heldStart({}, first)
    const { wrapper, api, start, server, reply, conflict } = chat
    await wrapper.get('form textarea').setValue('A')
    await wrapper.get('.enqueue').trigger('click')
    const { sessionId, runId } = first.snapshot
    const completed = { kind: 'completed' as const, sessionId, runId, sequence: 2 }
    api.emitFor('native.updated', sessionId, completed)
    await flushPromises()
    expect(start).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ prompt: 'A', after: { runId, sequence: 2 } })
    )

    // Der Hauptprozess vermerkt den Auftrag vor der Antwort des Anbieters.
    const { commandId, prompt } = start.mock.calls[0]![0]
    const snapshot = applyNativeEvent(first.snapshot, completed)
    assert(!('reason' in snapshot))
    const turn = first.history[0]!
    const history = [{ ...turn, events: [...turn.events, completed] }]
    server.state = { snapshot, history: [...history, { commandId, prompt, events: [] }] }
    const foreign = [task('B'), task('C')]
    await conflict({ text: 'Fremder Entwurf', items: foreign })
    if (proof === 'passend') server.state = { snapshot, history }
    resolveFollowUpStart(reply, reason, proof, commandId)
    await flushPromises()
    if (proof === 'bearbeitet') {
      await wrapper.get('section.queue .edit').trigger('click')
      await wrapper.get('section.queue textarea').setValue('Neuer Folgeauftrag')
      await wrapper.get('section.queue .apply').trigger('click')
    }
    await wrapper.get(stored ? '.queue .stored' : '.queue .local').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expectOpenFollowUps(chat, proof, foreign, commandId)
  }
)

it('sichert die neue Kennung vor dem Wiederholungsstart und stellt die alte nach Neustart nicht wieder her', async () => {
  const row = task('Einmal', 'x')
  const { wrapper, start, api, server, reply } = await refusedStart(row)
  let savedAtStart: SavedDraft | undefined
  start.mockImplementationOnce(() => {
    savedAtStart = structuredClone(server.saved)
    return reply.promise
  })

  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  const { commandId, prompt } = start.mock.calls[1]![0]
  expect(commandId).not.toBe(row.id)
  expect(prompt).toBe(row.text)
  expect(savedAtStart).toMatchObject({ items: [{ ...row, id: commandId }] })
  expect(savedAtStart?.revision).not.toBe('r1')

  const accepted = started(commandId, prompt)
  wrapper.unmount()
  // Ein neuer Store sieht nur die beim Anbietereinstieg gesicherte Fassung und den Verlauf.
  api.answer(native.snapshot, () => ({ value: { ...accepted, draft: savedAtStart } }))
  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  expect(reopened.findAll('section.queue li')).toHaveLength(0)
  const { sessionId, runId } = accepted.snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(reopened.find('.queue .next').exists()).toBe(false)
  expect(start).toHaveBeenCalledTimes(2)
})

it('wartet nach der abgewiesenen Wiederholungssicherung auf die Entwurfswahl und einen neuen Klick', async () => {
  const row = task('Vorher', 'x')
  const changed = task('Nachher', 'x')
  const { wrapper, start, api, server } = await refusedStart(row)
  const { saveDraft } = api.native
  const foreign = { ...server.saved, revision: 'r2', text: 'Fremder Entwurf', items: [changed] }
  server.saved = foreign

  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledOnce()
  expect(saveDraft).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ previous: 'r1' }))
  const attempted = saveDraft.mock.calls[0]![0].draft.items
  expect(attempted).toEqual([{ ...row, id: expect.any(String) }])
  expect(attempted[0]?.id).not.toBe(row.id)
  await expect(saveDraft.mock.results[0]!.value).resolves.toEqual({ reason: 'busy' })
  expect(server.saved).toEqual(foreign)

  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
  await wrapper.get('.queue .stored').trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(foreign.text)
  expect(server.saved.items).toMatchObject([{ ...changed, id: expect.any(String) }])
  paused(wrapper, [changed.text])
  expect(start).toHaveBeenCalledOnce()

  start.mockImplementationOnce(async ({ commandId, prompt }) => ({ value: started(commandId, prompt) }))
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  const { commandId, prompt } = start.mock.calls[1]![0]
  expect(commandId).not.toBe(row.id)
  expect(prompt).toBe(changed.text)
  const { sessionId, runId } = started(commandId, prompt).snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expect(start).toHaveBeenCalledTimes(2)
})

it('sendet die Wiederholung bei einem Speicherfehler nicht', async () => {
  const row = task('Einmal', 'x')
  const { wrapper, start, api, server } = await refusedStart(row)
  const { saveDraft } = api.native
  saveDraft.mockResolvedValueOnce({ reason: 'storage' })

  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledOnce()
  expect(saveDraft).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      previous: 'r1',
      draft: expect.objectContaining({ items: [{ ...row, id: expect.any(String) }] })
    })
  )
  expect(saveDraft.mock.calls[0]![0].draft.items[0]?.id).not.toBe(row.id)
  expect(server.saved).toMatchObject({ revision: 'r1', items: [row] })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
})

it.each(['stored', 'local'])(
  'bewahrt B bei der Entwurfswahl %s, wenn die fremde Revision nur den Composer ändert',
  async (choice) => {
    const { wrapper, start, server, api } = await savedEditAfterStart()
    const previous = server.saved.revision
    server.saved = { ...server.saved, revision: 'r2', text: 'Fremder Text' }
    const field = wrapper.get<HTMLTextAreaElement>('form textarea')
    await field.setValue('Eigener Text')
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.saveDraft).toHaveBeenLastCalledWith(expect.objectContaining({ previous }))
    await expect(api.native.saveDraft.mock.results.at(-1)?.value).resolves.toEqual({ reason: 'busy' })

    await wrapper.get(`.queue .${choice}`).trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(field.element.value).toBe(choice === 'stored' ? 'Fremder Text' : 'Eigener Text')
    expect(start).toHaveBeenCalledOnce()
    paused(wrapper, ['B'])
    expectFreshItem(server.saved, 'B', 'x')
  }
)

it('stellt das gesicherte B mit neuer Kennung aus dem Entwurf neben dem Startverlauf von A wieder her', async () => {
  const { wrapper, api, start, server } = await savedEditAfterStart()
  wrapper.unmount()
  const reopened = mountWithApp(NativeChat, { props, api }).wrapper
  await flushPromises()
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
  paused(reopened, ['B'])
  expectFreshItem(server.saved, 'B', 'x')
})

it.each(['stored', 'local'])('bewahrt die bewusste Rückänderung auf A bei der Entwurfswahl %s', async (choice) => {
  const { wrapper, start, api, reply, server, conflict } = await heldStart({ items: [task('A', 'x')] })
  await editQueued(wrapper, 'B')
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ prompt: 'B' }))
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  const { commandId, prompt } = start.mock.calls[0]![0]
  reply.resolve({ reason: 'unclear' })
  await flushPromises()
  server.state = { ...initial, history: [{ commandId, prompt, events: [] }] }
  await conflict({ text: 'Fremder Text', items: [] })

  await editQueued(wrapper, 'A')
  await wrapper.get(`.queue .${choice}`).trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
  paused(wrapper, ['A'])
  expectFreshItem(server.saved, 'A', commandId)
  expect(server.saved.items[0]?.id).not.toBe('x')
})

async function sameEditConflict(extra: SavedDraft['items'] = []) {
  const chat = await heldStart({ items: [task('A', 'x')] })
  const { wrapper, start, reply, server, conflict } = chat
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'x', prompt: 'A' }))
  server.state = started('x', 'A')
  reply.resolve({ reason: 'storage' })
  await flushPromises()
  await editQueued(wrapper, 'B')
  await conflict({ items: [task('B', 'x'), ...extra] })
  return chat
}

it.each(['stored', 'local'])('führt dieselbe Änderung auf B bei der Entwurfswahl %s einmal weiter', async (choice) => {
  const { wrapper, api, server, start } = await sameEditConflict()
  await wrapper.get(`.queue .${choice}`).trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledOnce()
  paused(wrapper, ['B'])
  expectFreshItem(server.saved, 'B', 'x')

  start.mockImplementationOnce(async ({ commandId, prompt }) => ({ value: started(commandId, prompt) }))
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledTimes(2)
  const { commandId, prompt, options } = start.mock.calls[1]![0]
  expect(commandId).not.toBe('x')
  expect(prompt).toBe('B')
  expect(options.profile).toBe('read-only')
  const { sessionId, runId } = started(commandId, prompt).snapshot
  api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
  await vi.advanceTimersByTimeAsync(180)
  expect(start).toHaveBeenCalledTimes(2)
  expect(wrapper.findAll('section.queue li')).toHaveLength(0)
  expect(server.saved.items).toEqual([])
})

it.each(['stored', 'local'])(
  'bewahrt einen eigenständigen Auftrag gleichen Wortlauts bei der Entwurfswahl %s',
  async (choice) => {
    const independent = task('B', 'anderer-auftrag')
    const { wrapper, start, server } = await sameEditConflict([independent])
    await wrapper.get(`.queue .${choice}`).trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(start).toHaveBeenCalledOnce()
    paused(wrapper, ['B', 'B'])
    expect(server.saved.items).toEqual([task('B', expect.any(String)), independent])
    expect(server.saved.items[0]?.id).not.toBe('x')
    expect(server.saved.items[0]?.id).not.toBe(independent.id)
  }
)

it.each(['stored', 'local'])(
  'lässt einen erfolgreich wiederholten Auftrag bei der Entwurfswahl %s entfernt',
  async (choice) => {
    const row = task('Einmal', 'x')
    const { wrapper, api, start, reply, server } = await refusedStart(row)
    await wrapper.get('.queue .next').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledTimes(2)
    const { commandId, prompt } = start.mock.calls[1]![0]
    expect(commandId).not.toBe(row.id)
    expect(prompt).toBe(row.text)
    expect(server.saved.items).toEqual([{ ...row, id: commandId }])
    const previous = server.saved.revision
    const accepted = started(commandId, prompt)
    server.state = accepted
    reply.resolve({ value: accepted })
    await flushPromises()

    server.saved = { ...server.saved, revision: 'r2', text: 'Fremder Text', items: [row] }
    await vi.advanceTimersByTimeAsync(180)
    expect(api.native.saveDraft).toHaveBeenLastCalledWith(expect.objectContaining({ previous }))
    await expect(api.native.saveDraft.mock.results.at(-1)?.value).resolves.toEqual({ reason: 'busy' })
    await wrapper.get(`.queue .${choice}`).trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    expect(wrapper.findAll('section.queue li')).toHaveLength(0)
    expect(server.saved.items).toEqual([])

    const { sessionId, runId } = accepted.snapshot
    api.emitFor('native.updated', sessionId, { kind: 'completed', sessionId, runId, sequence: 2 })
    await vi.advanceTimersByTimeAsync(180)
    expect(start).toHaveBeenCalledTimes(2)
  }
)
