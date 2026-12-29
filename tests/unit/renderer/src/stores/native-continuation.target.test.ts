import { expect, it, onTestFinished } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { deferred } from '@tests/support/deferred'
import { contract } from '@src/shared/contract'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import {
  basis,
  bound,
  chat,
  contextId,
  continuationFixture,
  opened,
  prepared,
  request,
  source
} from './native-continuation.testutil'

it('bindet die Übergabe auch nach zwei Listen mit demselben Ziel und späterer Rechteantwort (122)', async () => {
  const { api } = continuationFixture()
  const { store, shown } = prepared()
  const sessions = useWorkContextSessionsStore()
  sessions.follow()
  await flushPromises()
  const first = deferred<void>()
  const second = deferred<void>()
  onTestFinished(() => {
    first.resolve()
    second.resolve()
  })
  let queries = 0
  api.answer(contract.workContexts.access, async () => {
    await (++queries === 1 ? first : second).promise
    return { value: { sections: [], grants: [] } }
  })
  const opening = store.open(request)
  await flushPromises()
  expect(sessions.composer(opened)).toMatchObject({ kind: 'link', link: { contextId } })
  api.emit('workContexts.sessionsChanged', { at: 2 })
  await flushPromises()
  expect(queries).toBe(2)
  first.resolve()
  await flushPromises()
  expect(api.workContextContinuations.bind).not.toHaveBeenCalled()
  second.resolve()
  expect(await opening).toEqual({ session: opened })
  expect(api.workContextContinuations.bind).toHaveBeenCalledOnce()
  expect(shown).toHaveBeenCalledExactlyOnceWith(chat)
  expect(api.native.start).not.toHaveBeenCalled()
})

it('bindet bei Rückwahl erst nach Klärung zweier überlappender Listen am bestätigten Schreibziel (122)', async () => {
  const { api, saved, submittedDialog } = continuationFixture()
  const { wrapper, shown, other, choose, submit, expectRetained, release } = await submittedDialog('Bindung')
  const sessions = useWorkContextSessionsStore()
  sessions.follow()
  await flushPromises()
  api.answer(contract.workContextContinuations.list, () => ({ reason: 'storage' }))
  release()
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toBe('Bindung der Übergabe konnte nicht geprüft werden')
  expectRetained()
  api.answer(contract.workContextContinuations.list, () => ({ value: saved.list }))

  const first = sessions.links[0]!
  expect(first).toMatchObject({ contextId, session: opened })
  const second = { ...first, contextId: other }
  const afterChange = deferred<void>()
  const afterEvent = deferred<void>()
  api.answer(contract.workContexts.sessions, async () => {
    await afterChange.promise
    return { value: { links: [second], uses: [] } }
  })
  await choose(other)
  await submit()
  expect(api.workContexts.attachSession).toHaveBeenLastCalledWith({ contextId: other, session: opened, origin: true })
  // Die Meldung überholt das Nachlesen. Bis zur neuen Antwort zeigt die Liste noch das erste Ziel.
  api.answer(contract.workContexts.sessions, async () => {
    await afterEvent.promise
    return { value: { links: [second], uses: [] } }
  })
  api.emit('workContexts.sessionsChanged', { at: 3 })
  await flushPromises()
  afterChange.resolve()
  await flushPromises()
  expectRetained()
  expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(1)
  await choose(contextId)
  await submit()
  expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(1)
  expectRetained()

  afterEvent.resolve()
  await flushPromises()
  expect(sessions.composer(opened)).toMatchObject({ kind: 'link', link: { contextId: other } })
  api.answer(contract.workContexts.sessions, () => ({ value: { links: [first], uses: [] } }))
  await submit()
  expect(api.workContexts.attachSession.mock.calls).toEqual(
    [contextId, other, contextId].map((id) => [{ contextId: id, session: opened, origin: true }])
  )
  expect(api.workContextContinuations.bind).toHaveBeenCalledTimes(2)
  expect(saved.list).toMatchObject([{ contextId, session: opened }])
  expect(api.native.open).toHaveBeenCalledTimes(1)
  expect(api.native.start).not.toHaveBeenCalled()
  expect(shown).toHaveBeenCalledExactlyOnceWith(chat)
  expect(wrapper.emitted('close')).toHaveLength(1)
  wrapper.unmount()
})

it('liest nach gescheiterter Bindung am anderen Stand das zurückgewählte Schreibziel vor der Bindung (122)', async () => {
  const { api, saved, submittedDialog } = continuationFixture()
  const { wrapper, store, shown, text, other, choose, submit, expectRetained, release } =
    await submittedDialog('Bindung')
  const sessions = useWorkContextSessionsStore()
  api.answer(contract.workContextContinuations.list, () => ({ reason: 'storage' }))
  release()
  await flushPromises()
  expect(api.workContextContinuations.list).toHaveBeenCalledTimes(1)
  expect(saved.list).toMatchObject([{ contextId, text }])
  expect(wrapper.get('[role="alert"]').text()).toBe('Bindung der Übergabe konnte nicht geprüft werden')
  expectRetained()
  api.answer(contract.workContextContinuations.list, () => ({ value: saved.list }))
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
    saved.list = [confirmed]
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
  const { api, saved, dialog } = continuationFixture()
  const { wrapper, store, shown, text, setTarget, submit, expectRetained } = await dialog()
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
    saved.list = [{ ...bound, contextId: id, text }]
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
