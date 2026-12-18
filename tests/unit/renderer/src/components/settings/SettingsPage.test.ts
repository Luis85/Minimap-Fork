import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { absolutePath } from '@src/shared/brands'
import { readerDefaults, settingDefaults, type SettingValues } from '@src/shared/settings'
import { RIBBON_AREAS } from '@src/shared/ribbon-areas'
import type { SectionId } from '@src/renderer/src/settings/settings-sections'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useSettingsPageStore } from '@src/renderer/src/stores/settings-page'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import SettingsPage from '@src/renderer/src/components/settings/SettingsPage.vue'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

const folder = '/projekte/demo'

/** Die Abschnitte laden erst beim Zeigen (`SettingsSection.vue`). */
async function settled(): Promise<void> {
  await flushPromises()
  await vi.dynamicImportSettled()
  await flushPromises()
}

async function page(
  section: SectionId = 'general',
  values: Partial<SettingValues> = {},
  language: 'de' | 'en' = 'de',
  tray = true
) {
  const result = mountWithApp(SettingsPage, {
    language,
    attach: true,
    api: {
      app: { trayAvailable: () => Promise.resolve(tray) },
      settings: { all: () => Promise.resolve({ ...settingDefaults(), ...values }) }
    }
  })
  mounted = result.wrapper
  useEnvironmentStore().environment = { name: 'demo', path: absolutePath(folder) }
  useSettingsStore().follow()
  useSettingsPageStore().open(section)
  await settled()
  return result
}

type Page = Awaited<ReturnType<typeof page>>['wrapper']
const names = (wrapper: Page) => wrapper.findAll('select[name], input[name]').map((field) => field.attributes('name'))

describe('Seite Einstellungen: ein Abschnitt zur Zeit (app-rahmen/84, Entscheidungen 3 und 16)', () => {
  it('zeigt genau einen Abschnitt; der Titel heißt wie die Gruppe, ohne Geltung im Kopf', async () => {
    const { wrapper } = await page('documents')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.get('h1').text()).toBe('Dokumente')
    expect(wrapper.get('.settings-page').attributes('data-section')).toBe('documents')
    expect(wrapper.find('.settings-page-head .scope').exists()).toBe(false)
    expect(wrapper.findAll('h3').map((heading) => heading.text())).toEqual([
      'Lesedarstellung',
      'Lokale Historie',
      'Freigaben externer Bilder'
    ])
    expect(wrapper.find('select[name=language]').exists()).toBe(false)
  })

  it('bei Unterpunkten steht der Titel als „Gruppe / Abschnitt“', async () => {
    const { wrapper } = await page('connections')
    expect(wrapper.get('h1').text()).toBe('Anbieter / Verbindungen und Diagnose')
  })

  it('gilt der ganze Abschnitt nur für diesen Ordner, steht „Dieser Ordner · <Name>“ rechts im Kopf', async () => {
    const { wrapper } = await page('autopilot')
    expect(wrapper.get('h1').text()).toBe('Autopilot')
    expect(wrapper.get('.settings-page-head .scope').text()).toBe('Dieser Ordner · demo')
  })

  it('Englisch aus dem Katalog', async () => {
    const { wrapper } = await page('inbox-communication', {}, 'en')
    expect(wrapper.get('h1').text()).toBe('Inbox / Communication')
    expect(wrapper.get('.settings-page-head .scope').text()).toBe('This folder · demo')
  })

  it('ein neuer Abschnitt gibt dem Titel den Fokus', async () => {
    const { wrapper } = await page()
    useSettingsPageStore().open('extensions')
    await settled()
    expect(wrapper.get('h1').text()).toBe('Erweiterungen')
    expect(document.activeElement).toBe(wrapper.get('h1').element)
  })

  it('je Abschnitt bis Welle 2 die frühere Gruppe; zusammen nur die Einstellungen von früher, kein Zustand', async () => {
    const shown: (string | undefined)[] = []
    for (const section of ['general', 'documents', 'providers', 'autopilot', 'extensions', 'mcp-server'] as const) {
      const { wrapper } = await page(section)
      shown.push(...names(wrapper))
      mounted?.unmount()
      mounted = undefined
    }
    expect(shown.sort()).toEqual(
      [
        'auto-save',
        'close-button',
        'font',
        'language',
        'leading',
        'link-preview',
        'markdown-double-click',
        'markdown-mode',
        'selection-actions',
        'short-code',
        'theme',
        'width',
        ...RIBBON_AREAS.map((area) => `ribbon-${area}`),
        'extension-system-monitor',
        'extension-inbox',
        'extension-canvas',
        'extension-worktrees',
        'extensions-developer',
        'mcp-with-app',
        'mcp-port',
        'mcp-server-extensions',
        'mcp-server-inbox'
      ].sort()
    )
  })

  it('Tastatur: jedes Feld liegt in der Tab-Reihenfolge, nur der Titel nimmt den Fokus ohne Tab', async () => {
    const { wrapper } = await page('documents', {
      markdownImageAccess: { [folder]: { 'bilder.example.org': 'allow' } }
    })
    for (const control of wrapper.findAll('select, input, button')) {
      expect(control.attributes('tabindex')).toBeUndefined()
      expect(control.attributes('disabled')).toBeUndefined()
    }
    for (const button of wrapper.findAll('button')) expect(['button', 'submit']).toContain(button.attributes('type'))
    expect(wrapper.get('h1').attributes('tabindex')).toBe('-1')
  })
})

describe('Seite Einstellungen ohne Gliederung (app-rahmen/84, Entscheidung 3)', () => {
  it('mit Gliederung in der Seitenleiste: weder Filter noch Auswahlfeld auf der Seite', async () => {
    const { wrapper } = await page()
    expect(wrapper.get('.settings-page').attributes('data-outline')).toBe('shown')
    expect(wrapper.find('.settings-page-pick').exists()).toBe(false)
    expect(wrapper.find('input.settings-filter').exists()).toBe(false)
  })

  it('eingeklappte Seitenleiste: Filter und Auswahlfeld „Gruppe › Abschnitt“ oben; die Wahl zeigt den Abschnitt', async () => {
    const { wrapper } = await page('general', { sidebarCollapsed: true })
    expect(wrapper.get('.settings-page').attributes('data-outline')).toBe('hidden')
    expect(wrapper.get('input.settings-filter').attributes('aria-label')).toBe('Einstellungen filtern')
    const pick = wrapper.get<HTMLSelectElement>('select.settings-page-pick')
    expect(pick.attributes('aria-label')).toBe('Abschnitt')
    expect(pick.findAll('option').map((option) => option.text())).toEqual([
      'Allgemein',
      'Dokumente',
      'Anbieter › Vorgaben',
      'Anbieter › Verbindungen und Diagnose',
      'Inbox › Nachrichten',
      'Inbox › Ausführung',
      'Inbox › Kommunikation',
      'Inbox › Verbindungen und Diagnose',
      'Autopilot',
      'Workflow › Board',
      'Workflow › Vorlagen',
      'Erweiterungen',
      'MCP-Server'
    ])
    await pick.setValue('connections')
    await settled()
    expect(useSettingsPageStore().section).toBe('connections')
    expect(wrapper.get('h1').text()).toBe('Anbieter / Verbindungen und Diagnose')
  })

  it('ohne laufende Inbox fehlt ihre Gruppe; stand ihr Abschnitt da, steht Allgemein da', async () => {
    const { wrapper } = await page('inbox-messages', { sidebarCollapsed: true, disabledPlugins: ['inbox'] })
    const options = wrapper.findAll('select.settings-page-pick option').map((option) => option.text())
    expect(options.some((option) => option.startsWith('Inbox'))).toBe(false)
    expect(useSettingsPageStore().section).toBe('general')
  })
})

describe('Seite Einstellungen: Filter springt zur Zeile (app-rahmen/84, Entscheidung 7)', () => {
  it('Enter öffnet den ersten Treffer, die Zeile ist kurz markiert und ihr Feld hat den Fokus; der Filter ist leer', async () => {
    const { wrapper } = await page('documents', { sidebarCollapsed: true })
    const filter = wrapper.get<HTMLInputElement>('input.settings-filter')
    await filter.setValue('sprache')
    expect(wrapper.findAll('button.hit').map((hit) => hit.text())).toEqual(['SpracheAllgemein'])
    await filter.trigger('keydown', { key: 'Enter' })
    await settled()
    expect(useSettingsPageStore().section).toBe('general')
    expect(useSettingsPageStore().query).toBe('')
    const row = wrapper.get('[data-setting="language"]')
    await vi.waitFor(() => expect(row.attributes('data-flash')).toBe(''))
    expect(document.activeElement).toBe(row.get('select').element)
    // Die Markierung ist kurz.
    await vi.waitFor(() => expect(row.attributes('data-flash')).toBeUndefined(), { timeout: 2000 })
  })

  it('ohne Treffer „Keine Einstellung“ als Status', async () => {
    const { wrapper } = await page('general', { sidebarCollapsed: true })
    await wrapper.get('input.settings-filter').setValue('zzz')
    expect(wrapper.get('.no-hits').text()).toBe('Keine Einstellung')
    expect(wrapper.get('.no-hits').attributes('role')).toBe('status')
  })

  it('fehlt die Zeile im Abschnitt, bleibt der Fokus auf dem Titel', async () => {
    const { wrapper } = await page('general', { sidebarCollapsed: true })
    useSettingsPageStore().open('documents', 'history-days')
    await settled()
    await new Promise((resolve) => setTimeout(resolve, 1100))
    expect(wrapper.find('[data-flash]').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('h1').element)
  })
})

describe('Seite Einstellungen: Allgemein', () => {
  it('Sprache geht über den Hauptprozess (setLanguageSetting), nicht über settings.set, und folgt der Wahl im Menü', async () => {
    const { wrapper, api } = await page()
    const select = wrapper.get<HTMLSelectElement>('select[name=language]')
    expect(select.findAll('option').map((option) => option.text())).toEqual(['Wie das System', 'Deutsch', 'English'])
    expect(select.element.value).toBe('system')
    await select.setValue('en')
    expect(api.app.setLanguage).toHaveBeenLastCalledWith('en')
    expect(api.settings.set).not.toHaveBeenCalled()
    api.emit('settings.changed', { key: 'language', value: 'de' })
    await flushPromises()
    expect(select.element.value).toBe('de')
  })

  it('Automatisch speichern setzt autoSave und zeigt die Wahl im Menü', async () => {
    const { wrapper, api } = await page('general', { autoSave: true })
    const box = wrapper.get<HTMLInputElement>('input[name=auto-save]')
    expect(box.element.checked).toBe(true)
    await box.setValue(false)
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'autoSave', value: false })
    api.emit('settings.changed', { key: 'autoSave', value: true })
    await flushPromises()
    expect(box.element.checked).toBe(true)
  })
})

describe('Seite Einstellungen: Knopf Schließen (ADR 0025, app-rahmen/80)', () => {
  it('zeigt „In den Tray“ als Vorgabe und setzt closeButton; ein anderes Fenster folgt über settings.changed', async () => {
    const { wrapper, api } = await page()
    const select = wrapper.get<HTMLSelectElement>('select[name=close-button]')
    expect(select.findAll('option').map((option) => option.text())).toEqual(['In den Tray', 'Beenden'])
    expect(select.element.value).toBe('tray')
    await select.setValue('quit')
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'closeButton', value: 'quit' })
    api.emit('settings.changed', { key: 'closeButton', value: 'tray' })
    await flushPromises()
    expect(select.element.value).toBe('tray')
  })

  it('ohne Tray: „In den Tray“ nicht wählbar, „Beenden“ gilt sichtbar, der Grund steht als Wort (app-rahmen/81)', async () => {
    const { wrapper } = await page('general', {}, 'de', false)
    const select = wrapper.get<HTMLSelectElement>('select[name=close-button]')
    expect(select.findAll('option')[0]!.attributes('disabled')).toBeDefined()
    expect(select.element.value).toBe('quit')
    expect(wrapper.text()).toContain('Nicht verfügbar')
    expect(wrapper.text()).toContain('keinen Statusbereich')
  })

  it('kommt das Symbol später (Linux, DBus), wird „In den Tray“ wählbar und gilt wieder (app-rahmen/81)', async () => {
    const { wrapper, api } = await page('general', {}, 'de', false)
    const select = wrapper.get<HTMLSelectElement>('select[name=close-button]')
    expect(select.element.value).toBe('quit')
    api.emit('app.trayAvailableChanged', true)
    await flushPromises()
    expect(select.findAll('option')[0]!.attributes('disabled')).toBeUndefined()
    expect(select.element.value).toBe('tray')
    expect(wrapper.text()).not.toContain('Nicht verfügbar')
  })

  it('ohne Tray: der Grund beschreibt die Auswahl (aria-describedby), steht aber nicht in ihrem Namen', async () => {
    const { wrapper } = await page('general', {}, 'de', false)
    const select = wrapper.get<HTMLSelectElement>('select[name=close-button]')
    const status = wrapper.get('.settings-fields [role=status]')
    expect(select.element.closest('label')!.contains(status.element)).toBe(false)
    expect(status.attributes('id')).toBeTruthy()
    expect(select.attributes('aria-describedby')).toBe(status.attributes('id'))
  })

  it('ohne Tray, Englisch', async () => {
    const { wrapper } = await page('general', {}, 'en', false)
    expect(wrapper.text()).toContain('Not available')
  })

  it('Englisch aus dem Katalog', async () => {
    const { wrapper } = await page('general', { closeButton: 'quit' }, 'en')
    const select = wrapper.get<HTMLSelectElement>('select[name=close-button]')
    expect(select.findAll('option').map((option) => option.text())).toEqual(['To the tray', 'Quit'])
    expect(select.element.value).toBe('quit')
  })
})

describe('Seite Einstellungen: Dokumente', () => {
  it('Lesedarstellung mit denselben Feldern wie der Dialog „Aa“ und „Zurücksetzen“', async () => {
    const { wrapper, api } = await page('documents', { markdownReader: { ...readerDefaults(), theme: 'paper' } })
    expect(wrapper.get<HTMLSelectElement>('select[name=theme]').element.value).toBe('paper')
    await wrapper.get('select[name=font]').setValue('serif')
    expect(api.settings.set).toHaveBeenLastCalledWith({
      key: 'markdownReader',
      value: { ...readerDefaults(), theme: 'paper', font: 'serif' }
    })
    await wrapper.get('select[name=markdown-mode]').setValue('split')
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'markdownMode', value: 'split' })
    await wrapper.get('button.reset').trigger('click')
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'markdownReader', value: readerDefaults() })
  })

  it('Aufbewahrung der Lokalen Historie: dieselben Grenzen, „Grenzen anwenden“, folgt einer Änderung von außen', async () => {
    const { wrapper, api } = await page('documents')
    const form = wrapper.get('form.retention')
    const days = form.get<HTMLInputElement>('input[max="3650"]')
    expect(days.attributes('min')).toBe('1')
    expect(form.find('input[max="500"]').exists()).toBe(true)
    expect(form.find('input[max="4096"]').exists()).toBe(true)
    expect(form.text()).not.toContain('Die Grenzen gelten')
    api.emit('settings.changed', { key: 'markdownHistory', value: { enabled: true, days: 12, perFile: 50, mib: 250 } })
    await flushPromises()
    expect(days.element.value).toBe('12')
    await days.setValue('40')
    await form.trigger('submit')
    expect(api.settings.set).toHaveBeenLastCalledWith({
      key: 'markdownHistory',
      value: { enabled: true, days: 40, perFile: 50, mib: 250 }
    })
  })

  it('Freigaben externer Bilder: Hosts des geöffneten Ordners mit Zustand als Wort; „Entfernen“, der letzte nimmt den Ordner heraus', async () => {
    const other = { '/anderer/ordner': { 'fremd.example.org': 'allow' as const } }
    const { wrapper, api } = await page('documents', {
      markdownImageAccess: { ...other, [folder]: { 'b.example.org': 'block', 'a.example.org': 'allow' } }
    })
    const rows = () => wrapper.findAll('.image-grants li')
    expect(rows().map((row) => [row.get('.host').text(), row.get('.decision').text()])).toEqual([
      ['a.example.org', 'Erlaubt'],
      ['b.example.org', 'Blockiert']
    ])
    expect(rows()[0]!.get('button').attributes('aria-label')).toBe('Freigabe für a.example.org entfernen')
    await rows()[0]!.get('button').trigger('click')
    expect(api.settings.set).toHaveBeenLastCalledWith({
      key: 'markdownImageAccess',
      value: { ...other, [folder]: { 'b.example.org': 'block' } }
    })
    await rows()[0]!.get('button').trigger('click')
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'markdownImageAccess', value: other })
    expect(wrapper.find('.image-grants').exists()).toBe(false)
    expect(wrapper.get('.settings-empty').text()).toBe('Keine Freigaben')
  })
})
