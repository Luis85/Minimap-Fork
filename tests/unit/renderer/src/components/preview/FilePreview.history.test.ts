import { flushPromises } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import { open, text } from './file-preview.testutil'
vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
const path = 'Plan.md'
const version = {
  id: 'abe09898-1b18-45e8-8295-a75cc26b81e5',
  kind: 'named' as const,
  name: 'Entwurf',
  path,
  bytes: 5,
  at: 777
}
const entries = [version]

it('vergleicht den Stand mit dem Editor und sichert vor dem Übernehmen den aktuellen Text', async () => {
  const { wrapper, api } = await open(text('Heute'), { path })
  const history = api.preview.markdownHistory
  history.mockResolvedValue({ entries })
  await wrapper.get('.document-history').trigger('click')
  await vi.dynamicImportSettled()
  await flushPromises()
  history.mockResolvedValue({ entries, text: 'Früher' })
  await wrapper.get('.version-row').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('Erster Unterschied in Zeile 1.')
  expect(wrapper.get('.comparison').text()).toContain('Früher')
  expect(wrapper.get('.comparison').text()).toContain('Heute')
  await wrapper.get('.version-restore').trigger('click')
  await flushPromises()
  expect(history).toHaveBeenLastCalledWith({ action: 'restore', path, id: version.id, current: 'Heute' })
  expect(api.preview.save).not.toHaveBeenCalled()
  expect(wrapper.find('.file-preview .dirty').exists()).toBe(true)
  expect(api.preview.writeMarkdownDraft).toHaveBeenCalledWith(
    expect.objectContaining({ draft: { text: 'Früher', baseHash: 'h1', baseText: 'Heute' } })
  )
})
it('behält den Text bei gescheiterter Sicherung und verlangt vor dem Löschen eine Bestätigung', async () => {
  const { wrapper, api } = await open(text('Heute'), { path })
  const history = api.preview.markdownHistory
  history.mockResolvedValue({ entries, text: 'Früher' })
  await wrapper.get('.document-history').trigger('click')
  await vi.dynamicImportSettled()
  await flushPromises()
  await wrapper.get('.version-row').trigger('click')
  await flushPromises()
  history.mockResolvedValue({ reason: 'unavailable' })
  await wrapper.get('.version-restore').trigger('click')
  await flushPromises()
  expect(wrapper.find('.version-error').exists()).toBe(true)
  expect(wrapper.find('.dirty').exists()).toBe(false)
  const before = history.mock.calls.length
  await wrapper.get('.version-delete').trigger('click')
  expect(history.mock.calls).toHaveLength(before)
  history.mockResolvedValue({ entries: [] })
  await wrapper.get('.confirm-remove').trigger('click')
  expect(history).toHaveBeenLastCalledWith({ action: 'remove', path, id: version.id })
})
it('benennt den aktuellen Stand und schaltet die automatische Historie unabhängig von der Speicherung aus', async () => {
  const { wrapper, api } = await open(text('Heute'), { path })
  const history = api.preview.markdownHistory
  history.mockResolvedValue({ entries: [] })
  await wrapper.get('.document-history').trigger('click')
  await vi.dynamicImportSettled()
  await flushPromises()
  await wrapper.get('input.version-name').setValue('Start')
  await wrapper.get('form.version-save').trigger('submit')
  expect(history).toHaveBeenLastCalledWith({ action: 'name', path, text: 'Heute', name: 'Start' })
  await flushPromises()
  await wrapper.get('input.history-enabled').setValue(false)
  await wrapper.get('form.retention').trigger('submit')
  expect(api.settings.set).toHaveBeenCalledWith({
    key: 'markdownHistory',
    value: { enabled: false, days: 30, perFile: 50, mib: 250 }
  })
  expect(api.preview.save).not.toHaveBeenCalled()
})
