/** Prüft die Planwahl beim Laden und bei Fortschritt während eines Konflikts im nativen Chat. */
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { parse } from 'valibot'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { native, conversation } from '@src/shared/contract/native'
import type { SavedDraft } from '@src/shared/sessions/native-draft'
import type { NativePlan } from '@src/shared/sessions/native-plan'
import { config, runId } from '@src/shared/sessions/native-values'
import { sid } from '@tests/fakes/session-id'
import { deferred } from '@tests/support/deferred'
import { createFakeApi, type FakeApi } from '@tests/unit/fake-api'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'

const sessionId = sid('0b2bcfa8-161a-4896-ae95-df56a14b722f')
const free = parse(conversation, {
  snapshot: {
    sessionId,
    providerId: 'codex',
    accountId: 'local',
    threadId: 'thread',
    sequence: 0,
    lastRun: null,
    phase: 'free'
  },
  history: []
})
const first: SavedDraft = { text: 'A', revision: 'r1', quote: '', references: [], items: [] }
const steps = (...texts: string[]) => texts.map((text) => ({ text, done: false }))
const ownPlan: NativePlan = { commandId: 'lokal', goal: 'Plan L', phase: 'review', steps: steps('Lokal prüfen') }
const otherPlan: NativePlan = { commandId: 'extern', goal: 'Plan P', phase: 'review', steps: steps('Anderswo prüfen') }
const editedPlan: NativePlan = { ...ownPlan, steps: steps('Lokal genauer prüfen') }
const storedButton = '.queue .stored'
const localButton = '.queue .local'
const step = '.native-plan textarea'

type SnapshotReply = Awaited<ReturnType<FakeApi['native']['snapshot']>>

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})

function mountChat(api: FakeApi, local?: { text: string; plan: NativePlan }) {
  const pinia = createPinia()
  const draft = useNativeChatStore(pinia).draftFor(sessionId)
  if (local) Object.assign(draft, local)
  const { wrapper } = mountWithApp(NativeChat, { pinia, api, props: { sessionId, title: 'Planwahl' } })
  return { wrapper, draft }
}

function open(
  read: () => SnapshotReply | Promise<SnapshotReply>,
  stored: SavedDraft,
  local?: { text: string; plan: NativePlan }
) {
  const api = createFakeApi()
  api.answer(native.snapshot, read)
  api.answer(native.capabilities, () => ({
    value: {
      version: '1',
      models: [{ id: 'm', efforts: [], defaultEffort: null }],
      profiles: ['read-only'],
      features: { stream: 'confirmed', sandbox: 'confirmed' }
    }
  }))
  api.answer(native.saveDraft, ({ previous, draft }) => {
    if (previous !== stored.revision) return { reason: 'busy' }
    stored = draft
    return { value: true }
  })
  return { ...mountChat(api, local), api, saved: () => stored }
}

async function initialConflict(text: string) {
  const stored = { ...first, revision: 'r2', text, plan: otherPlan }
  const read = () => ({ value: { ...free, draft: stored } })
  const chat = open(read, stored, { text: 'B', plan: structuredClone(ownPlan) })
  await flushPromises()
  await vi.dynamicImportSettled()
  expect(chat.wrapper.get(localButton).text()).toBe('Aktuellen Entwurf')
  expect(chat.wrapper.get(storedButton).text()).toBe('Gespeicherten Entwurf')
  expect(chat.wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe('B')
  expect(chat.draft.plan).toEqual(ownPlan)
  expect(chat.wrapper.get<HTMLTextAreaElement>(step).element.value).toBe('Lokal prüfen')
  expect(chat.api.native.saveDraft).not.toHaveBeenCalled()
  return chat
}

it.each([
  { choice: 'lokal', button: localButton, plan: editedPlan, text: 'B' },
  { choice: 'gespeichert', button: storedButton, plan: otherPlan, text: 'C' }
])('behält den bearbeitbaren Plan bis zur Wahl $choice', async ({ button, plan, text }) => {
  const { wrapper, draft, api, saved } = await initialConflict('C')
  await wrapper.get(step).setValue('Lokal genauer prüfen')
  expect(draft.plan).toEqual(editedPlan)
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).not.toHaveBeenCalled()
  expect(saved()).toMatchObject({ revision: 'r2', text: 'C', plan: otherPlan })

  await wrapper.get(button).trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  expect(wrapper.find(storedButton).exists()).toBe(false)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe(text)
  expect(wrapper.get<HTMLTextAreaElement>(step).element.value).toBe(plan.steps[0]!.text)
  expect(draft.plan).toEqual(plan)
  expect(saved()).toMatchObject({ text, plan })
  if (button === localButton) {
    expect(api.native.saveDraft).toHaveBeenCalledExactlyOnceWith({
      sessionId,
      previous: 'r2',
      draft: expect.objectContaining({ text, plan })
    })
  } else expect(api.native.saveDraft).not.toHaveBeenCalled()
  expect(api.native.start).not.toHaveBeenCalled()
})

it('fragt auch bei gleichem Nachrichtentext nach, wenn sich die Pläne unterscheiden', async () => {
  const { wrapper, draft, api, saved } = await initialConflict('B')
  await vi.advanceTimersByTimeAsync(180)
  expect(draft.plan).toEqual(ownPlan)
  expect(wrapper.find(storedButton).exists()).toBe(true)
  expect(saved()).toMatchObject({ revision: 'r2', text: 'B', plan: otherPlan })
  expect(api.native.saveDraft).not.toHaveBeenCalled()
})

it('speichert bei der Wahl die inzwischen eingegangenen Planschritte gegen die fremde Revision', async () => {
  const storedPlan: NativePlan = { ...otherPlan, phase: 'drafting', steps: [] }
  const stored = { ...first, revision: 'r2', text: 'C', plan: storedPlan }
  const run = { sessionId, runId: parse(runId, 'fremder-anbieterlauf') }
  const settings = parse(config, { cwd: '/repo', model: 'm', effort: null, profile: 'read-only' })
  const started = { ...run, sequence: 1, kind: 'started' as const, config: settings }
  const active = parse(conversation, {
    snapshot: { ...free.snapshot, ...run, sequence: 1, phase: 'active', config: settings, pending: [] },
    history: [{ commandId: storedPlan.commandId, prompt: storedPlan.goal, events: [started] }]
  })
  const { wrapper, api, draft, saved } = open(() => ({ value: { ...free, draft: first } }), stored)
  await flushPromises()
  api.answer(native.replay, () => ({ value: active }))
  api.emitFor('native.updated', sessionId, started)
  await flushPromises()
  const pending = deferred<SnapshotReply>()
  api.answer(native.snapshot, () => pending.promise)

  await wrapper.get('form textarea').setValue('B')
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).toHaveBeenCalledExactlyOnceWith({
    sessionId,
    previous: 'r1',
    draft: expect.objectContaining({ text: 'B' })
  })
  expect(wrapper.find(storedButton).exists()).toBe(false)
  pending.resolve({ value: { ...active, draft: stored } })
  await flushPromises()
  expect(wrapper.get(storedButton).text()).toBe('Gespeicherten Entwurf')

  api.emitFor('native.updated', sessionId, { ...run, sequence: 2, kind: 'text-delta', text: '- [ ] Ver' })
  api.emitFor('native.updated', sessionId, {
    ...run,
    sequence: 3,
    kind: 'text-delta',
    text: 'lauf prüfen\n- [ ] Ergebnis lesen'
  })
  api.emitFor('native.updated', sessionId, { ...run, sequence: 4, kind: 'completed' })
  await vi.advanceTimersByTimeAsync(180)
  expect(api.native.saveDraft).toHaveBeenCalledTimes(1)
  expect(saved()).toEqual(stored)

  await wrapper.get(storedButton).trigger('click')
  await vi.advanceTimersByTimeAsync(180)
  await vi.dynamicImportSettled()
  const plan: NativePlan = { ...storedPlan, phase: 'review', steps: steps('Verlauf prüfen', 'Ergebnis lesen') }
  expect(draft.plan).toEqual(plan)
  expect(wrapper.findAll<HTMLTextAreaElement>(step).map(({ element }) => element.value)).toEqual([
    'Verlauf prüfen',
    'Ergebnis lesen'
  ])
  expect(api.native.saveDraft).toHaveBeenCalledTimes(2)
  expect(api.native.saveDraft).toHaveBeenLastCalledWith({
    sessionId,
    previous: 'r2',
    draft: expect.objectContaining({ text: 'C', plan })
  })
  expect(saved()).toMatchObject({ text: 'C', plan })
  expect(api.native.start).not.toHaveBeenCalled()
})

it.each([false, true])('sichert den gewählten Plan bei spätem Anbieterstart (neues Fenster: %s)', async (reopen) => {
  const storedPlan: NativePlan = { ...otherPlan, commandId: 'plan-vor-start', phase: 'drafting', steps: [] }
  const stored = { ...first, revision: 'r2', text: 'C', plan: storedPlan }
  const turn = { commandId: storedPlan.commandId, prompt: storedPlan.goal, events: [] }
  const waiting = parse(conversation, { ...free, history: [turn] })
  const chat = open(() => ({ value: { ...waiting, draft: stored } }), stored, {
    text: 'B',
    plan: structuredClone(ownPlan)
  })
  const { wrapper, api, draft, saved } = chat
  await flushPromises()
  expect(wrapper.get(storedButton).text()).toBe('Gespeicherten Entwurf')
  expect(draft.plan).toEqual(ownPlan)

  await wrapper.get(storedButton).trigger('click')
  expect(wrapper.find(storedButton).exists()).toBe(false)
  expect(wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe('C')
  expect(draft.plan?.commandId).toBe(turn.commandId)
  expect(saved()).toEqual(stored)

  let current: ReturnType<typeof mountChat> = chat
  let revisionBeforeStart = stored.revision
  let savesBeforeStart = 0
  if (reopen) {
    await vi.advanceTimersByTimeAsync(180)
    const savedBeforeStart = saved()
    revisionBeforeStart = savedBeforeStart.revision
    savesBeforeStart = api.native.saveDraft.mock.calls.length
    wrapper.unmount()
    api.answer(native.snapshot, () => ({ value: { ...waiting, draft: savedBeforeStart } }))
    current = mountChat(api)
    await flushPromises()
    expect(current.wrapper.get<HTMLTextAreaElement>('form textarea').element.value).toBe('C')
    expect(current.draft.plan?.commandId).toBe(turn.commandId)
  }

  const run = { sessionId, runId: parse(runId, 'spaeter-anbieterlauf') }
  const settings = parse(config, { cwd: '/repo', model: 'm', effort: null, profile: 'read-only' })
  const started = { ...run, sequence: 1, kind: 'started' as const, config: settings }
  const active = parse(conversation, {
    snapshot: { ...free.snapshot, ...run, sequence: 1, phase: 'active', config: settings, pending: [] },
    history: [{ ...turn, events: [started] }]
  })
  api.answer(native.replay, () => ({ value: active }))
  api.emitFor('native.updated', sessionId, started)
  await flushPromises()
  expect(api.native.replay).toHaveBeenCalledExactlyOnceWith({ sessionId, after: 0 })

  api.emitFor('native.updated', sessionId, {
    ...run,
    sequence: 2,
    kind: 'text-delta',
    text: '- [ ] Späten Start prüfen'
  })
  api.emitFor('native.updated', sessionId, { ...run, sequence: 3, kind: 'completed' })
  await vi.advanceTimersByTimeAsync(179)
  expect(api.native.saveDraft).toHaveBeenCalledTimes(savesBeforeStart)
  await vi.advanceTimersByTimeAsync(1)
  await vi.dynamicImportSettled()

  const plan: NativePlan = { ...storedPlan, phase: 'review', steps: steps('Späten Start prüfen') }
  expect(current.draft.plan).toEqual(plan)
  expect(current.wrapper.get<HTMLTextAreaElement>(step).element.value).toBe('Späten Start prüfen')
  expect(saved()).toMatchObject({ text: 'C', plan })
  expect(saved().revision).not.toBe(revisionBeforeStart)
  expect(api.native.saveDraft).toHaveBeenCalledTimes(savesBeforeStart + 1)
  expect(api.native.saveDraft).toHaveBeenLastCalledWith({ sessionId, previous: revisionBeforeStart, draft: saved() })
  expect(api.native.start).not.toHaveBeenCalled()
})
