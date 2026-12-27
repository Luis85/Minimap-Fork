import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { settings } from '@src/shared/contract/settings'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import SettingsHarness from '@src/renderer/src/components/settings/SettingsHarness.vue'

async function setup(language: 'de' | 'en' = 'de') {
  const api = createFakeApi()
  api.answer(settings.harness, () => ({ all: { steps: 3 }, folder: { steps: 4 }, patterns: ['secret'] }))
  api.answer(settings.saveHarness, () => ({ ok: true }))
  const mounted = mountWithApp(SettingsHarness, { api, language })
  await flushPromises()
  return mounted
}

it('zeigt den wirksamen Wert und sendet nur die geänderte Geltung ohne Ordnerpfad', async () => {
  const { wrapper, api } = await setup()
  const folder = wrapper.get('[data-harness="folder"]')
  expect(folder.text()).toContain('Wirksam 3')
  expect(folder.text()).toContain('Werkzeugaufrufe')
  await folder.get('[name=steps]').setValue('')
  await folder.get('[name=costUSD]').setValue('0.12')
  await folder.trigger('submit')
  expect(api.settings.saveHarness).toHaveBeenCalledExactlyOnceWith({
    scope: 'folder',
    value: { costUSD: 0.12 },
    seen: { steps: 4 }
  })
})

it('erhält Leerzeichen der Muster, lehnt leere Einträge ab und meldet veraltete Änderungen', async () => {
  const { wrapper, api } = await setup('en')
  api.settings.saveHarness.mockResolvedValue({ reason: 'stale' })
  const patterns = wrapper.get('[data-harness="patterns"]')
  await patterns.get('textarea').setValue('a\n\nb')
  await patterns.trigger('submit')
  expect(patterns.text()).toContain('Invalid input')
  expect(api.settings.saveHarness).not.toHaveBeenCalled()
  await patterns.get('textarea').setValue(' a \nb')
  await patterns.trigger('submit')
  await flushPromises()
  expect(api.settings.saveHarness).toHaveBeenCalledExactlyOnceWith({
    scope: 'patterns',
    value: [' a ', 'b'],
    seen: ['secret']
  })
  expect(patterns.text()).toContain('Changed elsewhere')
})

it('zeigt den gesperrten Stand und bietet ohne Umgebung keine Ordnerwahl an', async () => {
  const api = createFakeApi()
  api.answer(settings.harness, () => ({ all: {}, patterns: null }))
  const { wrapper } = mountWithApp(SettingsHarness, { api, language: 'de' })
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toContain('Modellläufe gesperrt')
  expect(wrapper.find('[data-harness="folder"]').exists()).toBe(false)
})

it.each(['de', 'en'] as const)(
  'erklärt auf %s die Grenze der Schwärzung beim Bearbeiten der Muster',
  async (language) => {
    const { wrapper } = await setup(language)
    const patterns = wrapper.get('[data-harness="patterns"]')
    const note = patterns.get('[role=note]').text()
    expect(note).toContain(language === 'de' ? 'Dateien' : 'files')
    expect(note).toContain(language === 'de' ? 'Werkzeugergebnisse' : 'tool results')
    expect(note).toContain(language === 'de' ? 'Anbieterprogramme' : 'provider CLIs')
    expect(note).not.toContain('secret')
  }
)

it('behält bei Schreibfehlern den Entwurf und zeigt nur den neutralen Fehler an', async () => {
  const { wrapper, api } = await setup('en')
  api.settings.saveHarness.mockRejectedValueOnce(new Error('secret'))
  const patterns = wrapper.get('[data-harness="patterns"]')
  const field = patterns.get('textarea')
  await field.setValue('draft')
  await patterns.trigger('submit')
  await flushPromises()
  expect(patterns.get('[role=status]').text()).toBe('Not saved')
  expect(field.element.value).toBe('draft')
  expect(api.settings.harness).toHaveBeenCalledTimes(1)
})
