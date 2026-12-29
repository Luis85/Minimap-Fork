import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { deferred } from '@tests/support/deferred'
import { mountWithApp } from '@tests/unit/mount'
import { targets } from '@src/shared/provider-settings'
import type { SessionLink } from '@src/shared/work-contexts/session-links'
import { useNativeContinuationStore } from '@src/renderer/src/stores/native-continuation'
import { useWorkContextDeletionStore } from '@src/renderer/src/stores/work-context-deletion'
import { useWorkContextSessionsStore } from '@src/renderer/src/stores/work-context-sessions'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'
import NativeContinuation from '@src/renderer/src/components/sessions/NativeContinuation.vue'

// „In neuem Chat fortsetzen“ (M15, Ticket 70; D07, D22, D37, D41): Grundkontext prüfen und
// redigieren, Empfänger wechseln, Abbrechen schreibt nichts, Öffnen sendet nichts.

const source = 'ec678d71-042f-4024-ad50-21a833240cd1'
const id = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const summary = { id, projectId: 'p', title: 'Git-Leiste', revision: 3, created: 1, updated: 1 }
const basis = { contextId: id, revision: 3, sections: ['goal'], digest: '0123456789abcdef' }
const material = { title: 'Git-Leiste', revision: 3, text: '# Git-Leiste · V3\n\n## Ziel\n- Leiste bauen\n', basis }
const own: SessionLink = {
  session: source,
  contextId: id,
  origin: true,
  role: 'target',
  instance: 'codex',
  account: 'origin',
  created: 1,
  updated: 1
}
const use = {
  session: source,
  contextId: id,
  revision: 1,
  sections: ['goal'],
  commandId: 'c',
  outcome: 'sent' as const,
  at: 1
}

const mounted: { unmount(): void }[] = []
afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount()
  vi.restoreAllMocks()
})

async function setup(props: Record<string, unknown> = {}) {
  const { wrapper, api, pinia } = mountWithApp(NativeContinuation, {
    attach: true,
    language: 'de',
    props: { source, providerId: 'codex', cwd: '/repo', ...props },
    api: {
      providers: { targets: vi.fn().mockResolvedValue(Object.values(targets)) },
      native: { start: vi.fn(), open: vi.fn(), transfer: vi.fn() },
      workContexts: {
        list: vi.fn().mockResolvedValue({ value: [summary] }),
        attachSession: vi.fn(),
        sessions: vi.fn().mockResolvedValue({ value: { links: [own], uses: [] } }),
        read: vi.fn().mockResolvedValue({ reason: 'storage' })
      },
      workContextSources: {
        list: vi.fn().mockResolvedValue({ value: { sources: [], uses: [use], candidates: [] } })
      },
      workContextContinuations: {
        material: vi.fn().mockResolvedValue({ value: material }),
        bind: vi.fn().mockResolvedValue({ value: true }),
        list: vi.fn().mockResolvedValue({ value: [] })
      }
    }
  })
  mounted.push(wrapper)
  await useWorkContextSessionsStore(pinia).load()
  await flushPromises()
  await flushPromises()
  return { wrapper, api, pinia }
}

it('zeigt den Grundkontext des Schreibziels als bearbeitbaren Text und nennt Nachgeladenes', async () => {
  const { wrapper } = await setup()
  expect((wrapper.find('select.work-context').element as HTMLSelectElement).value).toBe(id)
  expect((wrapper.find('textarea.handoff-text').element as HTMLTextAreaElement).value).toBe(material.text)
  expect(wrapper.find('.version').text()).toContain('Git-Leiste · V3')
  expect(wrapper.find('.loaded').text()).toBe('Nachgeladen · 1 Quelle · nicht übernommen')
  const options = wrapper.findAll('select.target option').map((item) => item.attributes('value'))
  expect(options[0]).toBe('codex')
  expect(
    options.every((value) => Object.values(targets).some((item) => item.kind === 'native' && item.instanceId === value))
  ).toBe(true)
})

it('schreibt beim Abbrechen nichts und startet keinen Auftrag', async () => {
  const { wrapper, api } = await setup()
  await wrapper.find('button.cancel').trigger('click')
  expect(wrapper.emitted('close')).toHaveLength(1)
  expect(api.native.open).not.toHaveBeenCalled()
  expect(api.native.start).not.toHaveBeenCalled()
  expect(api.workContextContinuations.bind).not.toHaveBeenCalled()
})

it('öffnet mit dem redigierten Text und dem gewählten Empfänger einen Entwurf', async () => {
  const { wrapper, pinia } = await setup()
  const open = vi.spyOn(useNativeContinuationStore(pinia), 'open').mockResolvedValue({ session: 'neu' as never })
  await wrapper.find('select.target').setValue('claude')
  await wrapper.find('textarea.handoff-text').setValue('Nur das Ziel, ohne Altlasten')
  await wrapper.find('button.open').trigger('click')
  await flushPromises()
  expect(open).toHaveBeenCalledWith({
    source,
    instance: 'claude',
    cwd: '/repo',
    text: 'Nur das Ziel, ohne Altlasten',
    context: { id, basis }
  })
  expect(wrapper.emitted('close')).toHaveLength(1)
})

it('prüft nach gescheiterter Bindung neu für denselben Chat und meldet einen geänderten Stand', async () => {
  const { wrapper, pinia, api } = await setup()
  const store = useNativeContinuationStore(pinia)
  vi.spyOn(store, 'open').mockResolvedValue({ failure: 'bind', session: 'neu' as never })
  const changed = { ...material, revision: 4, basis: { ...basis, revision: 4, digest: 'fedcba9876543210' } }
  api.workContextContinuations.material.mockResolvedValue({ value: changed })
  await wrapper.find('button.open').trigger('click')
  await flushPromises()
  expect(wrapper.find('[role="alert"]').text()).toBe('Arbeitsstand geändert · neu prüfen')
  expect(wrapper.find('button.open').text()).toBe('Bestätigen')
  // Das Schreibziel des soeben geöffneten Chats steht schon fest. Nur die Bindung fehlt.
  const links = useWorkContextSessionsStore(pinia)
  api.workContexts.sessions.mockResolvedValue({ value: { links: [own, { ...own, session: 'neu' }], uses: [] } })
  await links.load()
  expect(links.composer('neu')).toMatchObject({ kind: 'link', link: { contextId: id } })
  const recheck = vi.spyOn(store, 'recheck').mockResolvedValue(true)
  await wrapper.find('button.open').trigger('click')
  await flushPromises()
  expect(api.workContexts.attachSession).not.toHaveBeenCalled()
  expect(recheck).toHaveBeenCalledTimes(1)
  expect(recheck).toHaveBeenCalledWith('neu', source, material.text, { id, basis: changed.basis })
  expect(wrapper.emitted('close')).toHaveLength(1)
})

it('entfernt Titel und Grundtext sofort und verwirft ein verspätetes Nachladen (122)', async () => {
  const { wrapper, api, pinia } = await setup()
  const old = deferred<{ value: typeof material }>()
  api.workContextContinuations.material.mockReturnValueOnce(old.promise)
  await wrapper.get('button.reload').trigger('click')
  expect(api.workContextContinuations.material).toHaveBeenCalledTimes(2)
  useWorkContextDeletionStore(pinia).follow()
  api.emit('workContextDeletion.deleted', { id, at: 1 })
  await flushPromises()
  const cleared = () => {
    expect(wrapper.get('.version').text()).toBe('Quelle gelöscht')
    expect(wrapper.text()).not.toContain(summary.title)
    expect(wrapper.get('textarea').element.value).toBe('')
    expect(wrapper.get('button.open').attributes('disabled')).toBeDefined()
  }
  cleared()
  old.resolve({ value: material })
  await flushPromises()
  cleared()
  await wrapper.get('button.cancel').trigger('click')
  expect(wrapper.emitted('close')).toHaveLength(1)
  expect(api.native.open).not.toHaveBeenCalled()
  expect(api.native.start).not.toHaveBeenCalled()
  expect(api.workContextContinuations.bind).not.toHaveBeenCalled()
})

it('behält eine eigene Eingabe und öffnet erst nach ausdrücklicher Wahl ohne Stand (122)', async () => {
  const { wrapper, api, pinia } = await setup()
  const open = vi.spyOn(useNativeContinuationStore(pinia), 'open').mockResolvedValue({ failure: 'open' })
  const ownText = 'Mein eigener Auftrag'
  await wrapper.get('textarea').setValue(ownText)
  useWorkContextDeletionStore(pinia).follow()
  api.emit('workContextDeletion.deleted', { id, at: 1 })
  await flushPromises()
  expect(wrapper.get('textarea').element.value).toBe(ownText)
  expect(wrapper.get('button.open').attributes('disabled')).toBeDefined()
  expect(open).not.toHaveBeenCalled()
  await wrapper.get('select.work-context').setValue('')
  await wrapper.get('button.open').trigger('click')
  expect(open).toHaveBeenCalledWith({ source, instance: 'codex', cwd: '/repo', text: ownText, context: undefined })
  expect(api.native.start).not.toHaveBeenCalled()
})

it('verliert beim Wechsel zu einem anderen Stand weder dessen Fassung noch eigene Eingaben (122)', async () => {
  const { wrapper, api, pinia } = await setup()
  const other = { ...summary, id: crypto.randomUUID(), title: 'Dateibaum' }
  useWorkContextsStore(pinia).contexts.push(other)
  await flushPromises()
  const old = deferred<{ value: typeof material }>()
  api.workContextContinuations.material.mockReturnValueOnce(old.promise)
  await wrapper.get('button.reload').trigger('click')
  const next = { ...material, title: other.title, text: 'Dateibaum bauen', basis: { ...basis, contextId: other.id } }
  api.workContextContinuations.material.mockResolvedValueOnce({ value: next })
  await wrapper.get('select.work-context').setValue(other.id)
  await flushPromises()
  expect(wrapper.get('textarea').element.value).toBe(next.text)
  await wrapper.get('textarea').setValue('Eigener Text zum Dateibaum')
  useWorkContextDeletionStore(pinia).follow()
  api.emit('workContextDeletion.deleted', { id, at: 1 })
  old.resolve({ value: material })
  await flushPromises()
  expect(wrapper.get('.version').text()).toContain(other.title)
  expect(wrapper.get('textarea').element.value).toBe('Eigener Text zum Dateibaum')
  expect(wrapper.get('button.open').attributes('disabled')).toBeUndefined()
})

it.each(['anderer Stand', 'ohne Stand'])(
  'löst den alten Grundtext vor der ersten Eingabe nach dem Wechsel · %s (122)',
  async (choice) => {
    const { wrapper, api, pinia } = await setup()
    const open = vi.spyOn(useNativeContinuationStore(pinia), 'open').mockResolvedValue({ failure: 'open' })
    const other = { ...summary, id: crypto.randomUUID(), title: 'Dateibaum' }
    useWorkContextsStore(pinia).contexts.push(other)
    await flushPromises()
    const read = deferred<{ value: typeof material }>()
    api.workContextContinuations.material.mockReturnValueOnce(read.promise)
    const withContext = choice === 'anderer Stand'
    await wrapper.get('select.work-context').setValue(withContext ? other.id : '')
    const field = wrapper.get('textarea')
    await field.setValue(field.element.value + 'X')
    useWorkContextDeletionStore(pinia).follow()
    api.emit('workContextDeletion.deleted', { id, at: 1 })
    const next = { ...material, title: other.title, text: '# Dateibaum', basis: { ...basis, contextId: other.id } }
    read.resolve({ value: next })
    await flushPromises()
    expect(field.element.value).toBe('X')
    expect(open).not.toHaveBeenCalled()
    await wrapper.get('button.open').trigger('click')
    const context = withContext ? { id: other.id, basis: next.basis } : undefined
    expect(open).toHaveBeenCalledWith({ source, instance: 'codex', cwd: '/repo', text: 'X', context })
    expect(api.native.start).not.toHaveBeenCalled()
  }
)

it('übernimmt beim Zurückwechseln nur die neu angeforderte Fassung desselben Stands (122)', async () => {
  const { wrapper, api, pinia } = await setup()
  const other = { ...summary, id: crypto.randomUUID(), title: 'Dateibaum' }
  useWorkContextsStore(pinia).contexts.push(other)
  await flushPromises()
  const old = deferred<{ value: typeof material }>()
  api.workContextContinuations.material.mockReturnValueOnce(old.promise)
  await wrapper.get('button.reload').trigger('click')
  const next = { ...material, text: 'Neues Ziel', revision: 4, basis: { ...basis, revision: 4 } }
  api.workContextContinuations.material
    .mockResolvedValueOnce({ reason: 'storage' })
    .mockResolvedValueOnce({ value: next })
  await wrapper.get('select.work-context').setValue(other.id)
  await wrapper.get('select.work-context').setValue(id)
  await flushPromises()
  old.resolve({ value: material })
  await flushPromises()
  expect(wrapper.get('textarea').element.value).toBe(next.text)
  expect(wrapper.get('.version').text()).toContain('Git-Leiste · V4')
})
