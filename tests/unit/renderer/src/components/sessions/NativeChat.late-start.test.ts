/** Späte Antworten auf einen Start nach Entwurfswahl oder erneutem Öffnen desselben Chats. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, assert, expect, it, onTestFinished, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { native, type NativeDraft } from '@src/shared/contract/native'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { applyNativeEvent } from '@src/shared/sessions/native-session'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { initial, running } from './native-chat-context-world'

const props = { sessionId: initial.snapshot.sessionId, title: 'Test' }
const options = { model: 'm', profile: 'read-only', effort: null } as const
const task = (text: string, id = text) => ({ id, text, quote: '', references: [], options })

function started(commandId: string, prompt: string, references: NativeDraft['references'] = []) {
  const { snapshot } = running
  assert(snapshot.phase === 'active')
  const { sessionId, sequence, runId, config } = snapshot
  const event = { kind: 'started' as const, sessionId, sequence, runId, config }
  return { snapshot, history: [{ commandId, prompt, references, events: [event] }] }
}

afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

async function heldStart(draft: Partial<SavedDraft>, state = initial) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const api = fakeApi()
  const { start, saveDraft } = api.native
  const reply = deferred<Awaited<ReturnType<typeof start>>>()
  onTestFinished(() => reply.resolve({ reason: 'unclear' }))
  const server = {
    state,
    saved: { revision: 'r1', text: '', quote: '', references: [], items: [], ...draft } satisfies SavedDraft
  }
  api.answer(native.capabilities, () => ({
    value: {
      version: '1',
      models: [{ id: options.model, efforts: [], defaultEffort: null }],
      features: { stream: 'confirmed' },
      profiles: ['read-only']
    }
  }))
  api.answer(native.snapshot, () => ({ value: { ...server.state, draft: server.saved } }))
  api.answer(native.start, () => reply.promise)
  api.answer(native.saveDraft, ({ previous, draft }) => {
    if (previous !== server.saved.revision) return { reason: 'busy' }
    server.saved = draft
    return { value: true }
  })
  const { wrapper, pinia } = mountWithApp(NativeChat, { props, api })
  await flushPromises()
  async function conflict(incoming: Partial<SavedDraft>) {
    server.saved = { ...server.saved, ...incoming, revision: 'r2' }
    await vi.advanceTimersByTimeAsync(180)
    expect(saveDraft).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ previous: 'r1' }))
    expect(wrapper.get('.queue .stored').text()).toBe('Gespeicherten Entwurf')
  }
  return { wrapper, pinia, api, reply, server, start, conflict }
}

function paused(wrapper: VueWrapper, texts: string[]) {
  expect(wrapper.findAll('section.queue li p').map((row) => row.text())).toEqual(texts)
  expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
}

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
  { reason: 'permission-required', proof: 'passend', stored: true },
  { reason: 'permission-required', proof: 'passend', stored: false },
  { reason: 'permission-required', proof: 'andere Kennung', stored: true },
  { reason: 'storage', proof: 'ohne', stored: true },
  { reason: 'unclear', proof: 'ohne', stored: true }
] as const)(
  'bewahrt nur offene Aufträge nach $reason (Beleg $proof, gespeichert $stored)',
  async ({ reason, proof, stored }) => {
    const first = started('vorher', 'Vorher')
    const { wrapper, api, start, server, reply, conflict } = await heldStart({}, first)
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
    if (proof === 'ohne') reply.resolve({ reason })
    else reply.resolve({ reason, refusedCommandId: proof === 'passend' ? commandId : 'anderer' })
    await flushPromises()
    await wrapper.get(stored ? '.queue .stored' : '.queue .local').trigger('click')
    await vi.advanceTimersByTimeAsync(180)
    const expected = proof === 'passend' ? [...foreign, task('A', commandId)] : foreign
    expect(wrapper.find('.queue .stored').exists()).toBe(false)
    expect(start).toHaveBeenCalledOnce()
    expect.soft(server.saved.items).toEqual(expected)
    paused(
      wrapper,
      expected.map((item) => item.text)
    )
  }
)
