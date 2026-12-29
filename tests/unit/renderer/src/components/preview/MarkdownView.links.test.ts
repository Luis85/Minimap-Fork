import { useShownSurfacesStore } from '@src/renderer/src/composables/use-shown-surface'
import { afterEach, it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import MarkdownView from '@src/renderer/src/components/preview/MarkdownView.vue'
import { useSettingsStore } from '@src/renderer/src/stores/settings'

async function open() {
  const html = '<a title="a.md">A</a><a title="b.md#B">B</a><a href="https://example.invalid/x" title="falsch">Netz</a>'
  const mounted = mountWithApp(MarkdownView, {
    props: { html, context: { profile: 'file', path: 'docs/Index.md' } },
    attach: true
  })
  await flushPromises()
  return mounted
}

afterEach(() => vi.useRealTimers())
it('wartet beim Überfahren und ignoriert die verspätete Antwort des vorigen Ziels', async () => {
  const { wrapper, api } = await open()
  vi.useFakeTimers()
  let complete!: (reply: { kind: 'text'; text: string }) => void
  api.search.linkExcerpt
    .mockReturnValueOnce(
      new Promise((resolve) => {
        complete = resolve
      })
    )
    .mockResolvedValueOnce({ kind: 'text', text: 'Aktuell' })
  const [a, b] = wrapper.findAll('a')
  const { surfaces } = useShownSurfacesStore()
  expect(surfaces.size).toBe(0)
  await a!.trigger('mouseover')
  await vi.advanceTimersByTimeAsync(349)
  expect(api.search.linkExcerpt).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(api.search.linkExcerpt).toHaveBeenCalledWith({ path: 'docs/a.md' })
  await b!.trigger('mouseover')
  await vi.advanceTimersByTimeAsync(350)
  expect(wrapper.get('[role=tooltip]').text()).toContain('Aktuell')
  expect([...surfaces.values()]).toEqual([{ paths: ['docs/b.md'] }])
  complete({ kind: 'text', text: 'Zu spät' })
  await vi.advanceTimersByTimeAsync(0)
  expect(wrapper.get('[role=tooltip]').text()).not.toContain('Zu spät')
  expect([...surfaces.values()]).toEqual([{ paths: ['docs/b.md'] }])
  await b!.trigger('mouseout')
  expect(surfaces.size).toBe(0)
  expect(wrapper.find('[role=tooltip]').exists()).toBe(false)
  wrapper.unmount()
})

it('zeigt bei Tastaturfokus für externe Links nur die Adresse und erklärt fehlende Dateien', async () => {
  const { wrapper, api } = await open()
  const [a, , web] = wrapper.findAll('a')
  await web!.trigger('focusin')
  await flushPromises()
  expect(wrapper.get('[role=tooltip]').text()).toBe('https://example.invalid/x')
  expect(api.search.linkExcerpt).not.toHaveBeenCalled()
  expect(api.preview.documentImage).not.toHaveBeenCalled()
  expect(api.preview.externalImage).not.toHaveBeenCalled()
  expect(api.app.openExternal).not.toHaveBeenCalled()
  api.search.linkExcerpt.mockResolvedValue({ kind: 'missing' })
  await a!.trigger('focusin')
  await flushPromises()
  expect(wrapper.get('[role=tooltip]').text()).toContain('fehlt')
  useSettingsStore().set('markdownLinkPreview', false)
  await flushPromises()
  await web!.trigger('focusin')
  expect(wrapper.find('[role=tooltip]').exists()).toBe(false)
  wrapper.unmount()
})

it('liest den Bezug erst beim Aufklappen und bietet die Quelle mit Kontext an', async () => {
  const { wrapper, api } = await open()
  expect(api.search.markdownLinks).not.toHaveBeenCalled()
  api.search.markdownLinks.mockResolvedValue({
    outgoing: [{ source: 'docs/Index.md', target: 'B.md#B', kind: 'link', line: 7, context: 'Weiter' }],
    incoming: [{ source: 'A.md', target: 'docs/Index.md', kind: 'link', line: 4, context: 'Hier weiterlesen' }],
    truncated: false
  })
  api.explorer.linkTarget.mockResolvedValue(null)
  const details = wrapper.get<HTMLDetailsElement>('.document-references')
  const { surfaces } = useShownSurfacesStore()
  expect(surfaces.size).toBe(0)
  details.element.open = true
  await details.trigger('toggle')
  await flushPromises()
  expect([...surfaces.values()]).toEqual([{ paths: ['A.md', 'docs/B.md'] }])
  expect(details.text()).toContain('Hier weiterlesen')
  await details.get('button').trigger('click')
  expect(api.explorer.linkTarget).toHaveBeenCalledWith('A.md')
  details.element.open = false
  await details.trigger('toggle')
  expect(surfaces.size).toBe(0)
  // Vor einem weiteren toggle darf ein schnelles Aufklappen keine alten Verweise zeigen.
  details.element.open = true
  expect(details.find('button').exists()).toBe(false)
  wrapper.unmount()
})

it('meldet für eine Ordnervorschau auch die eingeblendeten Namen und löst die Meldung bei Escape', async () => {
  const { wrapper, api } = await open()
  const { surfaces } = useShownSurfacesStore()
  api.search.linkExcerpt.mockResolvedValue({ kind: 'folder', names: ['test.txt'] })
  const link = wrapper.get('a')
  link.element.setAttribute('title', 'ordner')
  await link.trigger('focusin')
  await flushPromises()
  expect(wrapper.get('[role=tooltip]').text()).toContain('test.txt')
  expect([...surfaces.values()]).toEqual([{ paths: ['docs/ordner', 'docs/ordner/test.txt'] }])
  await link.trigger('keydown', { key: 'Escape' })
  expect(surfaces.size).toBe(0)
  wrapper.unmount()
})
