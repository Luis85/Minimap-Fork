import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import MarkdownView from '@src/renderer/src/components/preview/MarkdownView.vue'

async function openWiki(paths: string[], path?: string) {
  const api = createFakeApi()
  api.search.markdownPaths.mockResolvedValue({ paths, truncated: false })
  api.explorer.linkTarget.mockResolvedValue(null)
  const html = '<a data-wiki="Plan#Start" title="Plan#Start">Los</a>'
  const { wrapper } = mountWithApp(MarkdownView, { api, props: { context: { profile: 'file', path }, html } })
  await flushPromises()
  await wrapper.get('a').trigger('click')
  await flushPromises()
  return { wrapper, api }
}

it('öffnet bei Doppelnamen die Auswahl und prüft erst nach der Wahl die konkrete Datei', async () => {
  const { wrapper, api } = await openWiki(['eins/Plan.md', 'zwei/Plan.md'], 'docs/Index.md')
  expect(wrapper.get('details').element.open).toBe(true)
  expect(wrapper.get('a').attributes('data-state')).toBe('unresolved')
  expect(api.explorer.linkTarget).not.toHaveBeenCalled()
  await wrapper.findAll('button')[1]!.trigger('click')
  expect(api.explorer.linkTarget).toHaveBeenCalledWith('zwei/Plan.md')
  expect(api.preview.save).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('legt nur nach Freigabe und ohne Überschreiben eine neue Datei an', async () => {
  const { wrapper, api } = await openWiki([], 'docs/Index.md')
  const dialogs = useDialogsStore()
  const button = wrapper.get('details button')
  await button.trigger('click')
  expect(dialogs.question?.body).toBe('docs/Plan.md')
  dialogs.answer(false)
  await flushPromises()
  expect(api.preview.save).not.toHaveBeenCalled()
  api.preview.save.mockResolvedValue({ ok: true, hash: 'h1' })
  await button.trigger('click')
  dialogs.answer(true)
  await flushPromises()
  expect(api.preview.save).toHaveBeenCalledExactlyOnceWith({
    path: 'docs/Plan.md',
    text: '',
    overwrite: false,
    expectedHash: null
  })
  wrapper.unmount()
})

it('fragt ohne vertrauenswürdigen Bezugspfad keinen Index ab', async () => {
  const { wrapper, api } = await openWiki([])
  expect(api.search.markdownPaths).not.toHaveBeenCalled()
  expect(api.preview.save).not.toHaveBeenCalled()
  expect(wrapper.find('details').exists()).toBe(false)
  wrapper.unmount()
})
