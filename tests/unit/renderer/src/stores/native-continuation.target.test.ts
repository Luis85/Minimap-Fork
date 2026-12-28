import { expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { deferred } from '@tests/support/deferred'
import { contract } from '@src/shared/contract'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { chat, contextId, continuationFixture, opened } from './native-continuation.testutil'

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
