import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { deferred } from '@tests/support/deferred'
import { mountWithApp } from '@tests/unit/mount'
import type { Continuation } from '@src/shared/work-contexts/continuations'
import { useNativeContinuationStore } from '@src/renderer/src/stores/native-continuation'
import { useWorkContextDeletionStore } from '@src/renderer/src/stores/work-context-deletion'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import NativeContinuationDraft from '@src/renderer/src/components/sessions/NativeContinuationDraft.vue'

// Die gebundene Übergabe am Eingabefeld (M15, Ticket 70): Zustand als Wort, Text lesbar, Sperre
// mit Grund und neuer Prüfung, Entfernen nur vor der Verwendung.

const session = '0b2bcfa8-161a-4896-ae95-df56a14b722f'
const bound: Continuation = {
  session,
  source: 'alt',
  contextId: '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11',
  derivationId: '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f12',
  digest: '0123456789abcdef',
  text: 'Weiter mit dem Export',
  created: 1
}

const mounted: { unmount(): void }[] = []
afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount()
  vi.restoreAllMocks()
})

async function setup(item: Continuation) {
  const { wrapper, api, pinia } = mountWithApp(NativeContinuationDraft, {
    language: 'de',
    props: { sessionId: session, providerId: 'codex', phase: 'free' },
    api: {
      workContextContinuations: {
        drop: vi.fn().mockResolvedValue({ value: true }),
        list: vi.fn().mockResolvedValue({ value: [] })
      }
    }
  })
  mounted.push(wrapper)
  useNativeContinuationStore(pinia).items = [item]
  await flushPromises()
  return { wrapper, api, pinia }
}

it('zeigt die bereite Übergabe mit Text und lässt sie entfernen', async () => {
  const { wrapper, api } = await setup(bound)
  expect(wrapper.find('[role="status"]').text()).toContain('Bereit')
  expect(wrapper.find('.text').text()).toBe('Weiter mit dem Export')
  expect(wrapper.find('button.recheck').exists()).toBe(false)
  await wrapper.find('button.remove').trigger('click')
  await flushPromises()
  expect(api.workContextContinuations.drop).toHaveBeenCalledWith({ session })
})

it('nennt eine Sperre mit Grund und bietet neue Prüfung an', async () => {
  const { wrapper } = await setup({ ...bound, blocked: 'revoked' })
  expect(wrapper.find('[role="status"]').text()).toContain('Gesperrt · Freigabe widerrufen')
  expect(wrapper.find('button.recheck').exists()).toBe(true)
})

it('lässt eine verwendete Übergabe als Nachweis stehen', async () => {
  const { wrapper } = await setup({ ...bound, outcome: 'sent' })
  expect(wrapper.find('[role="status"]').text()).toContain('Übermittelt')
  expect(wrapper.find('button.remove').exists()).toBe(false)
})

it('bietet nach ungewisser Übermittlung neue Prüfung und Entfernen an', async () => {
  const { wrapper } = await setup({ ...bound, outcome: 'unclear' })
  expect(wrapper.find('[role="status"]').text()).toContain('Übermittlung ungewiss')
  expect(wrapper.find('button.recheck').exists()).toBe(true)
  expect(wrapper.find('button.remove').exists()).toBe(true)
})

it('nennt nach endgültigem Löschen des Stands „Quelle gelöscht“ statt still zu verschwinden (72)', async () => {
  const { wrapper, pinia } = await setup(bound)
  useNativeContinuationStore(pinia).items = []
  useWorkContextSessionsStore(pinia).deleted = [{ session, contextId: bound.contextId, kind: 'continuation' }]
  await flushPromises()
  expect(wrapper.find('[role="status"]').text()).toMatch(/Übergabe\s*Quelle gelöscht/)
  expect(wrapper.find('button.remove').exists()).toBe(false)
})

it('lässt nach dem Löschen auch bei später alter Liste nur „Quelle gelöscht“ stehen (122)', async () => {
  const { wrapper, api, pinia } = await setup(bound)
  const store = useNativeContinuationStore(pinia)
  const sessions = useWorkContextSessionsStore(pinia)
  const id = bound.contextId
  useWorkContextDeletionStore(pinia).follow()
  api.workContextContinuations.list.mockResolvedValueOnce({ value: [bound] })
  store.follow()
  await flushPromises()
  expect(wrapper.get('.text').text()).toBe(bound.text)

  const old = deferred<{ value: Continuation[] }>()
  api.workContextContinuations.list.mockReturnValueOnce(old.promise)
  const reading = store.load()
  api.emit('workContextDeletion.deleted', { id, at: 1 })
  expect(store.of(session)).toBeUndefined()
  api.workContexts.sessions.mockResolvedValue({
    value: { links: [], uses: [], deleted: [{ session, contextId: id, kind: 'continuation' }] }
  })
  await sessions.load()
  api.emit('workContexts.sessionsChanged', { at: 2 })
  await flushPromises()
  expect(wrapper.get('.state').text()).toBe('Quelle gelöscht')

  old.resolve({ value: [bound] })
  await reading
  expect(wrapper.get('.state').text()).toBe('Quelle gelöscht')
  expect(wrapper.text()).not.toContain(bound.text)
  expect(api.workContextContinuations.list).toHaveBeenCalledTimes(3)
  expect(api.native.start).not.toHaveBeenCalled()
})

it('übernimmt aus der laufenden Liste nur Übergaben anderer Stände (122)', async () => {
  const { wrapper, api, pinia } = await setup(bound)
  const store = useNativeContinuationStore(pinia)
  const other = { ...bound, session: 'anderer-chat', contextId: crypto.randomUUID(), text: 'Bleibt' }
  const old = deferred<{ value: Continuation[] }>()
  api.workContextContinuations.list.mockReturnValueOnce(old.promise)
  const reading = store.load()
  useWorkContextDeletionStore(pinia).follow()
  api.emit('workContextDeletion.deleted', { id: bound.contextId, at: 1 })
  old.resolve({ value: [bound, other] })
  await reading
  expect(store.items).toEqual([other])
  expect(wrapper.find('.text').exists()).toBe(false)
  expect(api.workContextContinuations.list).toHaveBeenCalledTimes(1)
})

it('hält die Neuprüfung mit der eigenen Eingabe offen, wenn die Übergabe verschwindet (122)', async () => {
  const { wrapper, api, pinia } = mountWithApp(NativeContinuationDraft, {
    attach: true,
    props: { sessionId: session, providerId: 'codex', phase: 'free' }
  })
  mounted.push(wrapper)
  useNativeContinuationStore(pinia).items = [{ ...bound, blocked: 'revoked' }]
  await flushPromises()
  const id = bound.contextId
  const title = 'Stand vor Löschung'
  const text = '# Stand vor Löschung · V2\n\n## Ziel\n- Export prüfen'
  const basis = { contextId: id, revision: 2, sections: ['goal'], digest: bound.digest }
  api.workContexts.list.mockResolvedValue({
    value: [{ id, projectId: crypto.randomUUID(), title, revision: 2, created: 1, updated: 1 }]
  })
  api.workContextContinuations.material.mockResolvedValue({ value: { title, revision: 2, text, basis } })
  useWorkContextDeletionStore(pinia).follow()
  await wrapper.get('button.recheck').trigger('click')
  await vi.dynamicImportSettled()
  await flushPromises()
  expect(wrapper.get('textarea').element.value).toBe(text)
  await wrapper.get('textarea').setValue('Mein neuer Vorschlag')

  api.emit('workContextDeletion.deleted', { id, at: 1 })
  await flushPromises()
  expect(wrapper.text()).not.toContain(bound.text)
  expect(wrapper.text()).not.toContain(title)
  expect(wrapper.get('.version').text()).toBe('Quelle gelöscht')
  expect(wrapper.get('textarea').element.value).toBe('Mein neuer Vorschlag')
  expect(wrapper.get('button.open').attributes('disabled')).toBeDefined()
  await wrapper.get('button.cancel').trigger('click')
  expect(wrapper.find('dialog').exists()).toBe(false)
  expect(api.workContextContinuations.bind).not.toHaveBeenCalled()
  expect(api.native.open).not.toHaveBeenCalled()
  expect(api.native.start).not.toHaveBeenCalled()
})
