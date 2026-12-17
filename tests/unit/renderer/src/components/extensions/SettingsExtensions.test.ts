import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import SettingsExtensions from '@src/renderer/src/components/extensions/SettingsExtensions.vue'
import type { ExtensionEntry } from '@src/renderer/src/extensions/extension-view'

const entries: ExtensionEntry[] = [
  {
    id: 'kosten',
    name: { en: 'Costs', de: 'Kosten' },
    origin: 'core',
    state: { kind: 'on' },
    parts: 'main',
    settings: [
      { key: 'budget', label: { en: 'Budget' }, kind: 'number', value: 200, min: 0 },
      {
        key: 'currency',
        label: { en: 'Currency', de: 'Währung' },
        kind: 'choice',
        value: 'eur',
        options: [
          { value: 'eur', label: { en: 'Euro' } },
          { value: 'usd', label: { en: 'US dollar', de: 'US-Dollar' } }
        ]
      }
    ]
  },
  { id: 'kaputt', name: { en: 'Broken' }, origin: 'core', state: { kind: 'failed', reason: 'crashed' }, parts: 'main' }
]

function list(props: Partial<InstanceType<typeof SettingsExtensions>['$props']> = {}) {
  return mountWithApp(SettingsExtensions, { props: { entries, origins: ['core'], ...props } }).wrapper
}

describe('Liste der Erweiterungen (erweiterungen/06, 07)', () => {
  it('ruhige Summenzeile bei Fehlschlägen, „fehlgeschlagen“ als einziges Wort in Rot', () => {
    const wrapper = list()
    expect(wrapper.get('.summary').text()).toBe('1 fehlgeschlagen')
    expect(wrapper.get('.summary').attributes('role')).toBe('status')
    expect(wrapper.get('[data-extension="kaputt"] .state').text()).toBe('fehlgeschlagen · abgestürzt')
    expect(wrapper.findAll('.state.failed')).toHaveLength(1)
    wrapper.unmount()
  })

  it('„Einstellungen“ klappt die Felder aus dem Schema auf; eine Änderung geht mit Schlüssel und Wert nach oben', async () => {
    const wrapper = list()
    const open = wrapper.get('[data-extension="kosten"] button[aria-expanded]')
    expect(open.attributes('aria-expanded')).toBe('false')
    expect(open.attributes('aria-label')).toBe('Einstellungen von Kosten')
    await open.trigger('click')
    expect(open.attributes('aria-expanded')).toBe('true')
    expect(open.attributes('aria-controls')).toBe(wrapper.get('.extension-settings').attributes('id'))
    // Beschriftungen ohne Deutsch stehen mit lang="en" (Q19).
    expect(wrapper.get('.extension-settings label span').attributes('lang')).toBe('en')
    await wrapper.get('input[name="kosten.budget"]').setValue('150')
    await wrapper.get('select[name="kosten.currency"]').setValue('usd')
    expect(wrapper.emitted('setting')).toEqual([
      ['kosten', 'budget', 150],
      ['kosten', 'currency', 'usd']
    ])
    await open.trigger('click')
    expect(wrapper.find('.extension-settings').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ohne `origins` je Ort ein Abschnitt, leere mit „Keine Erweiterungen“; „Entwicklung“ nur mit `withDeveloper`', () => {
    const all = list({ origins: undefined })
    expect(all.findAll('h3').map((heading) => heading.text())).toEqual([
      'Eingebaut',
      'Für alle Ordner',
      'Aus diesem Ordner'
    ])
    expect(all.findAll('.settings-empty').map((empty) => empty.text())).toEqual([
      'Keine Erweiterungen',
      'Keine Erweiterungen'
    ])
    expect(all.find('[data-origin="developer"]').exists()).toBe(false)
    all.unmount()
    const developer = list({ withDeveloper: true })
    expect(developer.find('[data-origin="developer"]').exists()).toBe(true)
    developer.unmount()
  })
})
