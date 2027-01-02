/** Testumgebung für verzögerte Startantworten und konkurrierende Entwurfsrevisionen. */
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { assert, expect, onTestFinished, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { native, type NativeDraft } from '@src/shared/contract/native'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp } from '@tests/unit/mount'
import { initial, running } from './native-chat-context-world'

export const props = { sessionId: initial.snapshot.sessionId, title: 'Test' }
const options = { model: 'm', profile: 'read-only', effort: null } as const
export const task = (text: string, id = text) => ({ id, text, quote: '', references: [], options })

export function started(commandId: string, prompt: string, references: NativeDraft['references'] = []) {
  const { snapshot } = running
  assert(snapshot.phase === 'active')
  const { sessionId, sequence, runId, config } = snapshot
  const event = { kind: 'started' as const, sessionId, sequence, runId, config }
  return { snapshot, history: [{ commandId, prompt, references, events: [event] }] }
}

export async function heldStart(draft: Partial<SavedDraft>, state = initial) {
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
      features: { stream: 'confirmed', sandbox: 'confirmed', steer: 'confirmed' },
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

export function paused(wrapper: VueWrapper, texts: string[]) {
  expect(wrapper.findAll('section.queue li p').map((row) => row.text())).toEqual(texts)
  expect(wrapper.get('section.queue [role="status"]').text()).toBe('Pausiert')
}

export async function editQueued(wrapper: VueWrapper, text: string) {
  await wrapper.get('section.queue .edit').trigger('click')
  await wrapper.get('section.queue textarea').setValue(text)
  await wrapper.get('section.queue .apply').trigger('click')
}

export async function refusedStart(row: SavedDraft['items'][number]) {
  const chat = await heldStart({ items: [row] })
  chat.start.mockResolvedValueOnce({ reason: 'busy' })
  await chat.wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(chat.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: row.id, prompt: row.text }))
  expect(chat.api.native.saveDraft).not.toHaveBeenCalled()
  return chat
}

export async function savedEditAfterStart() {
  const chat = await heldStart({ items: [task('A', 'x')] })
  const { wrapper, start, reply, server } = chat
  await wrapper.get('.queue .next').trigger('click')
  await flushPromises()
  expect(start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ commandId: 'x', prompt: 'A' }))
  reply.resolve({ reason: 'storage' })
  await flushPromises()
  server.state = started('x', 'A')
  await editQueued(wrapper, 'B')
  await vi.advanceTimersByTimeAsync(180)
  expect(server.saved.revision).not.toBe('r1')
  expect(server.saved.items).toEqual([task('B', expect.any(String))])
  return chat
}

export function expectFreshItem(saved: SavedDraft, text: string, commandId: string) {
  expect(saved.items).toEqual([task(text, expect.any(String))])
  expect(saved.items[0]?.id).not.toBe(commandId)
}

type FollowUpChat = Awaited<ReturnType<typeof heldStart>>
type FollowUpProof = 'passend' | 'andere Kennung' | 'ohne' | 'bearbeitet'

export function resolveFollowUpStart(
  reply: FollowUpChat['reply'],
  reason: 'permission-required' | 'storage' | 'unclear',
  proof: FollowUpProof,
  commandId: string
) {
  if (proof === 'ohne' || proof === 'bearbeitet') reply.resolve({ reason })
  else reply.resolve({ reason, refusedCommandId: proof === 'passend' ? commandId : 'anderer' })
}

export function expectOpenFollowUps(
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
