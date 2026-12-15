import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { contract } from '@src/shared/contract'
import type { IdeaVersion } from '@src/shared/contract/ideation'
import StudioPanel from '@src/renderer/src/components/studio/StudioPanel.vue'
import { useBrowserTabsStore } from '@src/renderer/src/stores/browser-tabs'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { mountWithApp } from '@tests/unit/mount'

const idea = 'Ein Kalender mit freien Zeiten'
function version(n: number): IdeaVersion {
  const id = '00000000-0000-4000-8000-00000000000' + n
  return { id, idea, path: `.minimap/studio/ideas/${id}/index.html`, createdAt: `2026-12-15T00:00:0${n}.000Z` }
}
const first = version(1)
const second = { ...version(2), parent: first.id, feedback: 'Pausen einplanen' }

let mounted: { unmount(): void }
afterEach(() => mounted.unmount())

async function setup(versions: IdeaVersion[] = []) {
  const { wrapper, api } = mountWithApp(StudioPanel, { attach: true })
  mounted = wrapper
  api.answer(contract.studio.create, () => ({ ok: true }))
  api.answer(contract.browser.restore, () => ({ tabs: [], active: 0, draft: null }))
  api.answer(contract.browser.openTab, () => ({ documentEpoch: 1 }))
  api.answer(contract.browser.save, () => true)
  api.answer(contract.ideation.history, () => ({ versions }))
  api.answer(contract.ideation.start, ({ parent }) => ({ id: parent ? second.id : first.id }))
  api.answer(contract.ideation.generate, ({ id }) => (id === first.id ? first : second))
  expect(api.ideation.history).not.toHaveBeenCalled()
  const click = async (control: string) => {
    await wrapper.get('[data-idea-' + control + ']').trigger('click')
    await flushPromises()
  }
  await click('open')
  const input = () => wrapper.get<HTMLTextAreaElement>('[data-idea-input]')
  const submit = async (value: string) => {
    await input().setValue(value)
    await click('submit')
  }
  const rows = () => wrapper.findAll('[data-idea-version]')
  return { wrapper, api, click, input, submit, rows }
}

it('öffnet beide Stände, auch bei laufender Recherche, und folgt dem aktiven Tab', async () => {
  const { wrapper, api, submit, rows } = await setup()
  let finish!: (result: { insights: string[] }) => void
  api.answer(
    contract.ideation.research,
    () =>
      new Promise((resolve) => {
        finish = resolve
      })
  )
  await wrapper.get('[data-idea-research]').setValue(true)
  await submit(idea)
  expect(api.ideation.start).toHaveBeenCalledWith({ idea, research: true })
  expect(wrapper.get('[data-idea-research-status]').text()).toContain('läuft')
  const tabs = useBrowserTabsStore()
  expect(tabs.active?.source).toEqual({ kind: 'file', path: first.path })
  await submit(second.feedback)
  expect(api.ideation.start).toHaveBeenLastCalledWith({
    idea,
    research: false,
    parent: first.id,
    feedback: second.feedback
  })
  expect(tabs.active?.source).toEqual({ kind: 'file', path: second.path })
  expect(rows()[1]!.text()).toContain(second.feedback)
  await tabs.activate(tabs.tabs[0]!.id)
  expect(rows()[0]!.attributes('aria-current')).toBe('true')
  finish({ insights: ['Feiertage prüfen'] })
  await flushPromises()
  await wrapper.get('[data-idea-insight]').trigger('click')
  expect(wrapper.get('[data-idea-input]').element).toHaveProperty('value', 'Feiertage prüfen')
})

it('öffnet gespeicherte Stände und behält Feedback nach einem Fehler je Version', async () => {
  const { api, rows, submit, click, input, wrapper } = await setup([second, first])
  await rows()[0]!.trigger('click')
  await flushPromises()
  api.ideation.generate.mockRejectedValueOnce(new Error())
  await submit('Buchung abschließen')
  expect(wrapper.get('[data-idea-status]').text()).toContain('fehlgeschlagen')
  await rows()[1]!.trigger('click')
  await flushPromises()
  expect(input().element.value).toBe('')
  await rows()[0]!.trigger('click')
  await flushPromises()
  expect(input().element.value).toBe('Buchung abschließen')
  await click('submit')
  expect(rows()[1]!.attributes('aria-current')).toBe('true')
})

it('bricht beide Aufträge ab und verwirft verspätete Ergebnisse', async () => {
  const { api, submit, click, input, wrapper, rows } = await setup()
  let finish!: (result: IdeaVersion) => void
  api.ideation.generate.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve
      })
  )
  api.ideation.research.mockImplementationOnce(() => new Promise(() => {}))
  await wrapper.get('[data-idea-research]').setValue(true)
  await submit(idea)
  await click('cancel')
  expect(api.ideation.cancel).toHaveBeenCalledExactlyOnceWith({ id: first.id })
  finish(first)
  await flushPromises()
  expect(rows()).toHaveLength(0)
  expect(input().element.value).toBe(idea)
  expect(wrapper.get('[data-idea-status]').text()).toContain('Abgebrochen')
})

it('hält Recherchefehler vom Entwurf getrennt und entfernt die Eingabe beim Umgebungswechsel', async () => {
  const { api, submit, input, wrapper } = await setup()
  api.answer(contract.ideation.research, () => ({ reason: 'failed' }))
  await wrapper.get('[data-idea-research]').setValue(true)
  await submit(idea)
  expect(wrapper.get('[data-idea-research-status]').text()).toContain('fehlgeschlagen')
  await input().setValue('Text')
  useEnvironmentStore().environment = null
  await flushPromises()
  expect(wrapper.find('[data-idea-input]').exists()).toBe(false)
})

it('behält nach verweigerter Freigabe den Text und startet beim nächsten Versuch ohne Recherche', async () => {
  const { api, submit, click, input, wrapper } = await setup()
  api.ideation.start.mockResolvedValueOnce({ reason: 'denied' })
  await submit(idea)
  expect(input().element.value).toBe(idea)
  expect(api.ideation.generate).not.toHaveBeenCalled()
  expect(wrapper.get('[data-idea-status]').text()).toBe('Nicht freigegeben')
  await click('submit')
  expect(api.ideation.research).not.toHaveBeenCalled()
  expect(useBrowserTabsStore().active?.source).toEqual({ kind: 'file', path: first.path })
})

it('beendet bei verspäteter Freigabe nach einem Abbruch den Auftrag ohne Modellaufruf', async () => {
  const { api, submit, click } = await setup()
  let approve!: (result: { id: string }) => void
  api.ideation.start.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        approve = resolve
      })
  )
  await submit(idea)
  await click('cancel')
  approve({ id: first.id })
  await flushPromises()
  expect(api.ideation.cancel).toHaveBeenCalledExactlyOnceWith({ id: first.id })
  expect(api.ideation.generate).not.toHaveBeenCalled()
})

it('verwirft ein Ergebnis aus der vorigen Umgebung', async () => {
  const { api, submit } = await setup()
  let finish!: (result: IdeaVersion) => void
  api.ideation.generate.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve
      })
  )
  await submit(idea)
  useEnvironmentStore().environment = null
  finish(first)
  await flushPromises()
  expect(api.ideation.cancel).toHaveBeenCalledExactlyOnceWith({ id: first.id })
  expect(api.studio.create).not.toHaveBeenCalled()
})
