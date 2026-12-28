import { describe, expect, it, vi, beforeEach, onTestFinished } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import type { FakeApi } from '../../../fake-api'
import { deferred } from '@tests/support/deferred'
import { contract } from '@src/shared/contract'
import {
  answerSecondChat,
  continuationFixture,
  delayedContinuations,
  basis,
  bound,
  chat,
  contextId,
  opened,
  pendingLocalDeletion,
  prepared,
  request,
  source
} from './native-continuation.testutil'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { useNativeContinuationStore } from '@src/renderer/src/stores/native-continuation'
import { useWorkContextDeletionStore } from '@src/renderer/src/stores/work-context-deletion'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'

let fixture: ReturnType<typeof continuationFixture>
let api: FakeApi
beforeEach(() => {
  fixture = continuationFixture()
  api = fixture.api
})

describe('Fortsetzung in einem neuen Chat (Ticket 70)', () => {
  it('öffnet einen Chat ohne Auftrag, macht den Stand zum Schreibziel ohne Anhang und bindet den Text', async () => {
    const { store, shown } = prepared()
    expect(await store.open(request)).toEqual({ session: opened })
    expect(api.native.open).toHaveBeenCalledWith({ providerId: 'codex', folder: 'f1' })
    expect(api.native.start).not.toHaveBeenCalled()
    expect(api.workContexts.attachSession).toHaveBeenCalledWith({ contextId, session: opened, origin: true })
    expect(api.workContextContinuations.bind).toHaveBeenCalledWith({
      id: contextId,
      session: opened,
      source,
      text: 'Weiter',
      basis
    })
    expect(store.of(opened)).toEqual(bound)
    // Der Text steht in der Bindung, nicht zusätzlich im Eingabefeld.
    expect(useNativeChatStore().existing(opened)?.text ?? '').toBe('')
    expect(shown).toHaveBeenCalledWith(chat)
  })

  it('legt ohne Arbeitsstand nur den Text ins Eingabefeld', async () => {
    const { store } = prepared()
    expect(await store.open({ ...request, context: undefined })).toEqual({ session: opened })
    expect(api.workContextContinuations.bind).not.toHaveBeenCalled()
    expect(api.workContexts.attachSession).not.toHaveBeenCalled()
    expect(useNativeChatStore().draftFor(opened).text).toBe('Weiter')
    // Gesichert, damit der Entwurf einen Neustart übersteht; gesendet wird nichts.
    expect(api.native.saveDraft).toHaveBeenCalledWith({
      sessionId: opened,
      previous: null,
      draft: expect.objectContaining({ text: 'Weiter', items: [] })
    })
    expect(api.native.start).not.toHaveBeenCalled()
  })

  it('meldet einen nicht geöffneten Chat und eine gescheiterte Bindung getrennt', async () => {
    const { store, shown } = prepared()
    api.answer(contract.workContextContinuations.bind, () => ({ reason: 'stale' }))
    expect(await store.open(request)).toEqual({ failure: 'bind', session: opened })
    expect(shown).not.toHaveBeenCalled()
    api.answer(contract.native.folders, () => ({ value: [] }))
    expect(await store.open(request)).toEqual({ failure: 'open' })
  })

  it('liest nach einem Versandversuch Ausgang oder Sperre neu', async () => {
    fixture.saved.list = [bound]
    const { store } = prepared()
    await store.load()
    fixture.saved.list = [{ ...bound, blocked: 'revoked' }]
    expect(await store.after(opened, () => Promise.resolve({ reason: 'wrong-request' }))).toEqual({
      reason: 'wrong-request'
    })
    expect(store.of(opened)?.blocked).toBe('revoked')
    // Gesperrt: kein weiterer Versuch erreicht den Hauptprozess, bis neu geprüft oder entfernt ist.
    const send = vi.fn()
    expect(await store.after(opened, send)).toEqual({ reason: 'wrong-request' })
    expect(send).not.toHaveBeenCalled()
    expect(await store.drop(opened)).toBe(false)
  })

  it('hält nach ungewisser Übermittlung den nächsten Auftrag an, bis neu geprüft oder entfernt ist', async () => {
    fixture.saved.list = [{ ...bound, outcome: 'unclear' }]
    const { store } = prepared()
    await store.load()
    const send = vi.fn()
    expect(await store.after(opened, send)).toEqual({ reason: 'wrong-request' })
    expect(send).not.toHaveBeenCalled()
    fixture.saved.list = [{ ...bound, outcome: 'sent' }]
    await store.load()
    send.mockResolvedValue({ value: true })
    expect(await store.after(opened, send)).toEqual({ value: true })
  })
})

describe('Beobachten der Übergaben (Ticket 70)', () => {
  it('liest die Übergaben beim Start, nach jeder Übergabe und nach geänderten Sessions der Stände', async () => {
    const store = useNativeContinuationStore()
    store.follow()
    const lists = () => vi.mocked(api.workContextContinuations.list).mock.calls.length
    await vi.waitFor(() => expect(lists()).toBe(1))
    fixture.saved.list = [bound]
    api.emit('workContextContinuations.changed', { session: opened, at: 1 })
    await vi.waitFor(() => expect(store.of(opened)).toEqual(bound))
    api.emit('workContexts.sessionsChanged', { at: 1 })
    await vi.waitFor(() => expect(lists()).toBe(3))
  })
})

it.each(['bestätigt', 'abgebrochen', 'abgelehnt'])(
  'beachtet beim Nachlesen der Übergabe den Ausgang des lokalen Löschens · %s (122)',
  async (action) => {
    const store = useNativeContinuationStore()
    const deletion = useWorkContextDeletionStore()
    const removed = action === 'bestätigt'
    const { material, old } = pendingLocalDeletion(api, removed)
    fixture.saved.list = [bound]
    await store.load()
    await deletion.ask(contextId)
    const reading = store.material(contextId)
    if (action === 'abgebrochen') deletion.cancel()
    else expect(await deletion.confirm(material.title)).toBe(removed)
    old.resolve({ value: material })
    expect(await reading).toEqual(removed ? undefined : material)
    expect(store.of(opened)).toEqual(removed ? undefined : bound)
    expect(api.workContextContinuations.material).toHaveBeenCalledTimes(1)
    expect(api.native.start).not.toHaveBeenCalled()
  }
)

it.each(['eigener Stand', 'anderer Stand'])(
  'prüft die Bindung vor dem Schließen des Dialogs erneut · gelöscht wurde der %s (122)',
  async (lost) => {
    const { wrapper, store, shown, text, other, expectRetained, removeAndRelease } =
      await fixture.submittedDialog('Bindung')
    const deleted = lost === 'eigener Stand' ? contextId : other
    await removeAndRelease(deleted)
    if (deleted === contextId) {
      expectRetained()
      expect(wrapper.get('button.open').attributes('disabled')).toBeDefined()
      await wrapper.get('select.work-context').setValue(other)
      await flushPromises()
      expect(wrapper.get('textarea').element.value).toBe(text)
      expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(1)
      await wrapper.get('button.open').trigger('click')
      await flushPromises()
      expect(api.workContexts.attachSession).toHaveBeenLastCalledWith({
        session: opened,
        contextId: other,
        origin: true
      })
      expect(useWorkContextSessionsStore().composer(opened)).toMatchObject({ kind: 'link', link: { contextId: other } })
    }
    expect(store.of(opened)?.text).toBe(text)
    expect(store.of(opened)?.contextId).toBe(deleted === contextId ? other : contextId)
    expect(api.native.open).toHaveBeenCalledTimes(1)
    expect(api.native.start).not.toHaveBeenCalled()
    expect(shown).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
  }
)

it('ersetzt den Quellchat nach einer Löschung während der Übersicht nicht (122)', async () => {
  const { wrapper, store, text, expectRetained, removeAndRelease } = await fixture.submittedDialog('Übersicht')
  expect(api.native.overview).toHaveBeenCalledTimes(1)
  expect(store.of(opened)?.text).toBe(text)
  await removeAndRelease(contextId)
  expect(store.of(opened)).toBeUndefined()
  expectRetained()
  expect(wrapper.get('button.open').attributes('disabled')).toBeDefined()
  expect(api.native.start).not.toHaveBeenCalled()
  wrapper.unmount()
})

it.each(['anderes Ziel', 'ohne Ziel', 'Lesefehler'])(
  'bindet nach Verlust des Stands nur an das nachgelesene neue Ziel · %s (122)',
  async (change) => {
    const { wrapper, store, other, setTarget, expectRetained, removeAndRelease } =
      await fixture.submittedDialog('Bindung')
    await removeAndRelease(contextId)
    await wrapper.get('select.work-context').setValue(other)
    await flushPromises()
    const attached = deferred<{ value: true }>()
    api.answer(contract.workContexts.attachSession, ({ contextId }) => {
      setTarget(contextId)
      return attached.promise
    })
    await wrapper.get('button.open').trigger('click')
    expect(api.workContexts.attachSession).toHaveBeenLastCalledWith({ session: opened, contextId: other, origin: true })
    if (change === 'anderes Ziel') setTarget(crypto.randomUUID())
    if (change === 'ohne Ziel') setTarget()
    if (change === 'Lesefehler') api.answer(contract.workContexts.sessions, () => ({ reason: 'storage' }))
    attached.resolve({ value: true })
    await flushPromises()
    expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(1)
    expect(store.of(opened)).toBeUndefined()
    expectRetained()
    expect(wrapper.get('[role="alert"]').text()).toBe('Übergabe nicht gebunden')
    expect(api.native.start).not.toHaveBeenCalled()
    wrapper.unmount()
  }
)

it('vertraut einer erfolgreichen Bindungsantwort ohne noch vorhandene Übergabe nicht (122)', async () => {
  const { store, shown } = prepared()
  api.answer(contract.workContextContinuations.list, () => ({ value: [] }))
  expect(await store.open(request)).toEqual({ failure: 'bind', session: opened })
  expect(shown).not.toHaveBeenCalled()
  expect(api.native.start).not.toHaveBeenCalled()
})

it('zeigt eine bestätigte Übergabe trotz späterem Wechsel des Schreibziels (122)', async () => {
  const { wrapper, store, shown, text, other, setTarget, removeAndRelease } = await fixture.submittedDialog('Bindung')
  await removeAndRelease(contextId)
  await wrapper.get('select.work-context').setValue(other)
  await flushPromises()
  const answer = deferred<{ value: true }>()
  api.answer(contract.workContextContinuations.bind, ({ id, text }) => {
    fixture.saved.list = [{ ...bound, contextId: id, text }]
    return answer.promise
  })
  await wrapper.get('button.open').trigger('click')
  await flushPromises()
  const sessions = useWorkContextSessionsStore()
  expect(sessions.composer(opened)).toMatchObject({ kind: 'link', link: { contextId: other } })
  expect(fixture.saved.list).toMatchObject([{ contextId: other, text }])
  expect(shown).not.toHaveBeenCalled()

  // Ein zweites Fenster ändert nur das Schreibziel, nachdem die Bindung bereits geschrieben ist.
  const later = crypto.randomUUID()
  setTarget(later)
  await sessions.load()
  expect(sessions.composer(opened)).toMatchObject({ kind: 'link', link: { contextId: later } })
  answer.resolve({ value: true })
  await flushPromises()

  expect(store.of(opened)).toMatchObject({ contextId: other, text })
  expect(sessions.composer(opened)).toMatchObject({ kind: 'link', link: { contextId: later } })
  expect(shown).toHaveBeenCalledWith(chat)
  expect(wrapper.emitted('close')).toHaveLength(1)
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(api.workContexts.attachSession).toHaveBeenCalledTimes(2)
  expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(2)
  expect(api.workContextContinuations.drop).not.toHaveBeenCalled()
  expect(api.native.start).not.toHaveBeenCalled()
  wrapper.unmount()
})

it.each(['älteste zuerst', 'neueste zuerst', 'alter Treffer', 'selbst gelöscht'])(
  'wartet bei mehrfach überholter Bestätigung auf die maßgebliche Liste · %s (122)',
  async (order) => {
    const { wrapper, store, shown, text, other, release } = await fixture.submittedDialog('Bindung')
    const previous = order === 'alter Treffer' ? [{ ...bound, text, derivationId: crypto.randomUUID() }] : []
    const read = api.workContextContinuations.list
    api.answer(contract.workContextContinuations.list, () => ({ value: previous }))
    store.follow()
    await flushPromises()
    expect(store.items).toEqual(previous)

    const delayed = () => delayedContinuations(api)
    // Erst die Meldung der Bindung, dann ihre Antwort, dann die Meldungen aus einem zweiten Fenster.
    const notification = delayed()
    api.emit('workContextContinuations.changed', { session: opened, at: 1 })
    const confirmation = delayed()
    release()
    await flushPromises()
    expect(read).toHaveBeenCalledTimes(3)
    const deletion = delayed()
    const deleted = order === 'selbst gelöscht' ? contextId : other
    api.emit('workContextDeletion.deleted', { id: deleted, at: 2 })
    api.emit('workContexts.sessionsChanged', { at: 2 })
    const latest = delayed()
    api.emit('workContexts.sessionsChanged', { at: 3 })
    const stale = () => {
      notification.resolve({ value: fixture.saved.list })
      confirmation.resolve({ value: fixture.saved.list })
      deletion.resolve({ value: fixture.saved.list })
    }
    if (order !== 'neueste zuerst') stale()
    await flushPromises()
    expect(shown).not.toHaveBeenCalled()
    expect(wrapper.emitted('close')).toBeUndefined()
    if (deleted !== contextId) expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    else expect(wrapper.get('button.cancel').attributes('disabled')).toBeUndefined()

    const present = order === 'älteste zuerst' || order === 'neueste zuerst'
    latest.resolve({ value: present ? fixture.saved.list : [] })
    await flushPromises()
    if (present) {
      expect(shown).toHaveBeenCalledWith(chat)
      expect(wrapper.emitted('close')).toHaveLength(1)
    } else {
      expect(shown).not.toHaveBeenCalled()
      expect(wrapper.emitted('close')).toBeUndefined()
      expect(wrapper.get('textarea').element.value).toBe(text)
      expect(wrapper.get('[role="alert"]').text()).toBe('Übergabe nicht gebunden')
    }
    if (order === 'neueste zuerst') stale()
    await flushPromises()
    expect(store.items).toEqual(present ? fixture.saved.list : [])
    expect(read).toHaveBeenCalledTimes(5)
    expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(1)
    expect(api.native.start).not.toHaveBeenCalled()
    wrapper.unmount()
  }
)

it.each(['storage', 'abgelehnt', 'ausstehend'])('meldet eine ungeprüfte Bindung · %s (122)', async (mode) => {
  const { wrapper, store, expectRetained, release } = await fixture.submittedDialog('Bindung')
  store.follow()
  await flushPromises()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  onTestFinished(() => void vi.useRealTimers())
  const old = delayedContinuations(api)
  release()
  await flushPromises()
  if (mode === 'storage') api.answer(contract.workContextContinuations.list, () => ({ reason: 'storage' }))
  if (mode === 'abgelehnt') api.answer(contract.workContextContinuations.list, () => Promise.reject(new Error()))
  if (mode === 'ausstehend') delayedContinuations(api)
  api.emit('workContexts.sessionsChanged', { at: 2 })
  await flushPromises()
  if (mode === 'ausstehend') await vi.advanceTimersByTimeAsync(10_000)
  expect(vi.getTimerCount()).toBe(0)
  old.resolve({ value: fixture.saved.list })
  await flushPromises()
  if (mode !== 'ausstehend') expect(store.items).toEqual([])
  expect(wrapper.get('[role="alert"]').text()).toBe('Bindung der Übergabe konnte nicht geprüft werden')
  expect(wrapper.get('button.open').attributes('disabled')).toBeUndefined()
  expectRetained()
  expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(1)
  expect(api.native.start).not.toHaveBeenCalled()
  wrapper.unmount()
})

it.each(['gelöscht', 'ungeprüft'])('öffnet bei der Wiederholung keinen zweiten Chat · %s (122)', async (state) => {
  const { wrapper, text, release, removeAndRelease } = await fixture.submittedDialog('Bindung')
  if (state === 'gelöscht') await removeAndRelease(contextId)
  else {
    api.answer(contract.workContextContinuations.list, () => ({ reason: 'storage' }))
    release()
    await flushPromises()
  }
  expect(wrapper.get('[role="alert"]').text()).toBe(
    state === 'gelöscht' ? 'Übergabe nicht gebunden' : 'Bindung der Übergabe konnte nicht geprüft werden'
  )
  expect(wrapper.get('button.cancel').attributes('disabled')).toBeUndefined()
  answerSecondChat(api)
  await wrapper.get('select.work-context').setValue('')
  await wrapper.get('button.open').trigger('click')
  await flushPromises()
  expect(api.native.open).toHaveBeenCalledTimes(1)
  expect(wrapper.get('option[value=""]').attributes('disabled')).toBeDefined()
  expect(wrapper.get('button.open').attributes('disabled')).toBeDefined()
  expect(wrapper.get('textarea').element.value).toBe(text)
  expect(wrapper.emitted('close')).toBeUndefined()
  expect(api.native.start).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('liest nach gescheiterter Bindung am anderen Stand das zurückgewählte Schreibziel vor der Bindung (122)', async () => {
  const { wrapper, store, shown, text, other, choose, submit, expectRetained, release } =
    await fixture.submittedDialog('Bindung')
  const sessions = useWorkContextSessionsStore()
  api.answer(contract.workContextContinuations.list, () => ({ reason: 'storage' }))
  release()
  await flushPromises()
  expect(api.workContextContinuations.list).toHaveBeenCalledTimes(1)
  expect(fixture.saved.list).toMatchObject([{ contextId, text }])
  expect(wrapper.get('[role="alert"]').text()).toBe('Bindung der Übergabe konnte nicht geprüft werden')
  expectRetained()
  api.answer(contract.workContextContinuations.list, () => ({ value: fixture.saved.list }))
  api.answer(contract.workContextContinuations.bind, () => ({ reason: 'storage' }))

  await choose(other)
  await submit()
  expect(sessions.composer(opened)).toMatchObject({ kind: 'link', link: { contextId: other } })
  expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(2)
  expect(api.workContextContinuations.bind).toHaveBeenLastCalledWith({
    id: other,
    session: opened,
    source,
    text,
    basis: { ...basis, contextId: other }
  })
  expect(wrapper.get('[role="alert"]').text()).toBe('Übergabe nicht gebunden')
  expectRetained()

  const answer = deferred<{ value: true }>()
  const confirmed = { ...bound, text, derivationId: crypto.randomUUID() }
  let targetAtBind: ReturnType<typeof sessions.composer> | undefined
  api.answer(contract.workContextContinuations.bind, () => {
    targetAtBind = sessions.composer(opened)
    fixture.saved.list = [confirmed]
    return answer.promise
  })
  await choose(contextId)
  expect(wrapper.get('textarea').element.value).toBe(text)
  expect(wrapper.get('button.open').text()).toBe('Bestätigen')
  await submit()
  expect(targetAtBind).toMatchObject({ kind: 'link', link: { contextId, session: opened } })
  expectRetained()
  answer.resolve({ value: true })
  await flushPromises()

  expect(api.workContexts.attachSession.mock.calls).toEqual(
    [contextId, other, contextId].map((id) => [{ contextId: id, session: opened, origin: true }])
  )
  expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(3)
  expect(api.workContextContinuations.bind).toHaveBeenLastCalledWith({
    id: contextId,
    session: opened,
    source,
    text,
    basis
  })
  expect(store.of(opened)).toEqual(confirmed)
  expect(wrapper.get('textarea').element.value).toBe(text)
  expect(shown).toHaveBeenCalledExactlyOnceWith(chat)
  expect(wrapper.emitted('close')).toHaveLength(1)
  expect(api.native.open).toHaveBeenCalledTimes(1)
  expect(api.native.start).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('bindet nach wiederholt abgelehnter Erstzuordnung erst nach bestätigter Zuordnung desselben Chats (122)', async () => {
  const { wrapper, store, shown, text, setTarget, submit, expectRetained } = await fixture.dialog()
  const sessions = useWorkContextSessionsStore()
  api.answer(contract.workContexts.attachSession, () => ({ reason: 'storage' }))
  for (const rejected of [1, 2]) {
    await submit()
    expect(api.workContexts.attachSession).toHaveBeenCalledTimes(rejected)
    expect(api.workContextContinuations.bind).not.toHaveBeenCalled()
    expect(sessions.composer(opened)).toEqual({ kind: 'none' })
    expect(store.of(opened)).toBeUndefined()
    expect(wrapper.get('[role="alert"]').text()).toBe('Übergabe nicht gebunden')
    expectRetained()
  }
  api.answer(contract.workContexts.attachSession, ({ contextId }) => {
    setTarget(contextId)
    return { value: true }
  })
  let targetAtBind: ReturnType<typeof sessions.composer> | undefined
  api.answer(contract.workContextContinuations.bind, ({ id, text }) => {
    targetAtBind = sessions.composer(opened)
    fixture.saved.list = [{ ...bound, contextId: id, text }]
    return { value: true }
  })
  expect(wrapper.get('button.open').text()).toBe('Bestätigen')
  await submit()

  expect(api.workContexts.attachSession.mock.calls).toEqual(
    Array.from({ length: 3 }, () => [{ contextId, session: opened, origin: true }])
  )
  expect(targetAtBind).toMatchObject({ kind: 'link', link: { contextId, session: opened } })
  expect(api.workContextContinuations.bind).toHaveBeenCalledExactlyOnceWith({
    id: contextId,
    session: opened,
    source,
    text,
    basis
  })
  expect(store.of(opened)).toMatchObject({ contextId, text })
  expect(wrapper.get('textarea').element.value).toBe(text)
  expect(shown).toHaveBeenCalledExactlyOnceWith(chat)
  expect(wrapper.emitted('close')).toHaveLength(1)
  expect(api.native.open).toHaveBeenCalledTimes(1)
  expect(api.native.start).not.toHaveBeenCalled()
  wrapper.unmount()
})
