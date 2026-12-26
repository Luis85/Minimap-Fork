import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { contract } from '@src/shared/contract'
import FixedExtensions from '@src/renderer/src/components/extensions/FixedExtensions.vue'
import source from '@src/renderer/src/components/extensions/FixedExtensions.vue?raw'
import SettingsExtensions from '@src/renderer/src/components/extensions/SettingsExtensions.vue'
import SettingsExtensionsGroup from '@src/renderer/src/components/settings/SettingsExtensionsGroup.vue'
import type { ExtensionEntry, ExtensionState } from '@src/renderer/src/extensions/extension-view'
import { applyScopedStyle } from '../scoped-style.testutil'

// Die Gruppe „Immer an“ gegen den Clickdummy `feste-erweiterungen` (oberflaechen-architektur/26, Entscheidungen 32,
// 46 und 47).
const fixed = (id: string, state: ExtensionState = { kind: 'fixed' }): ExtensionEntry => ({
  id,
  name: { en: id },
  origin: 'core',
  state,
  parts: 'main',
  fixed: true
})
const monitor: ExtensionEntry = {
  id: 'monitor',
  name: { en: 'Monitor' },
  origin: 'core',
  state: { kind: 'on' },
  parts: 'main'
}
const withSettings: ExtensionEntry = {
  ...fixed('costs'),
  settings: [{ key: 'budget', label: { en: 'Budget' }, kind: 'number', value: 200 }]
}
const crashed = fixed('sessions', { kind: 'failed', reason: 'crashed' })

const show = (entries: ExtensionEntry[]) => mountWithApp(SettingsExtensions, { props: { entries } }).wrapper
type Shown = Pick<VueWrapper, 'get' | 'findAll'>
const group = (wrapper: Shown) => wrapper.get<HTMLDetailsElement>('[data-origin="core"] details')
const ids = (rows: ReturnType<Shown['findAll']>) => rows.map((row) => row.attributes('data-extension'))
/** Der Text der Überschrift, wie ihn auch ein Vorleseprogramm bekommt, samt Leerzeichen (Entscheidung 137). */
const heading = (wrapper: Shown) => group(wrapper).get('summary').text()

describe('Gruppe „Immer an“ (oberflaechen-architektur/26)', () => {
  it('die festen stehen eingeklappt mit ihrer Zahl unter den schaltbaren, nach ihrer Kennung', () => {
    const wrapper = show([fixed('sessions'), fixed('board'), monitor])
    expect(group(wrapper).element.open).toBe(false)
    expect(heading(wrapper)).toBe('Immer an 2')
    expect(ids(group(wrapper).findAll('[data-extension]'))).toEqual(['board', 'sessions'])
    expect(ids(wrapper.findAll('[data-origin="core"] [data-extension]'))).toEqual(['monitor', 'board', 'sessions'])
    expect(
      group(wrapper)
        .findAll('.state')
        .map((state) => state.text())
    ).toEqual(['fest', 'fest'])
    expect(group(wrapper).find('input').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ohne feste keine Gruppe; stehen nur feste da, fehlt „Keine Erweiterungen“ im Abschnitt „Eingebaut“', () => {
    const without = show([monitor])
    expect(without.find('details').exists()).toBe(false)
    without.unmount()
    const only = show([fixed('board')])
    expect(only.find('[data-origin="core"] .settings-empty').exists()).toBe(false)
    only.unmount()
  })

  it('eine fehlgeschlagene feste klappt die Gruppe auf, zählt in der Überschrift und bleibt an ihrem Platz mit Wort und Grund', () => {
    const wrapper = show([fixed('board'), crashed, fixed('terminal'), monitor])
    expect(group(wrapper).element.open).toBe(true)
    expect(heading(wrapper)).toBe('Immer an 3 · 1 fehlgeschlagen')
    // Eine Rolle wie `status` nähme den Fehlschlag aus dem Namen des Umschalters.
    expect(group(wrapper).find('summary [role]').exists()).toBe(false)
    expect(ids(group(wrapper).findAll('[data-extension]'))).toEqual(['board', 'sessions', 'terminal'])
    expect(group(wrapper).get('[data-extension="sessions"] .state').text()).toBe('fehlgeschlagen · abgestürzt')
    // Die Summenzeile zählt die Liste darüber; die Gruppe nennt ihre Zahl selbst (Clickdummy).
    expect(wrapper.find('.summary').exists()).toBe(false)
    wrapper.unmount()
  })

  it('schlägt eine fehl, während die Seite steht, klappt sie auf; danach bleibt sie zu, wenn der Nutzer sie schließt', async () => {
    const wrapper = show([fixed('board'), fixed('sessions')])
    await wrapper.setProps({ entries: [fixed('board'), crashed] })
    expect(group(wrapper).element.open).toBe(true)
    await group(wrapper).get('summary').trigger('click')
    await wrapper.setProps({ entries: [crashed, fixed('board')] })
    expect(group(wrapper).element.open).toBe(false)
    wrapper.unmount()
  })

  it('nach dem Schließen klappt nur ein weiterer Fehlschlag wieder auf, nicht das Beheben', async () => {
    const failed = (id: string) => fixed(id, { kind: 'failed', reason: 'crashed' })
    const wrapper = show([failed('board'), fixed('sessions')])
    await group(wrapper).get('summary').trigger('click')
    expect(group(wrapper).element.open).toBe(false)
    await wrapper.setProps({ entries: [failed('board'), failed('sessions')] })
    expect(group(wrapper).element.open).toBe(true)
    await group(wrapper).get('summary').trigger('click')
    await wrapper.setProps({ entries: [failed('board'), fixed('sessions')] })
    expect(heading(wrapper)).toBe('Immer an 2 · 1 fehlgeschlagen')
    expect(group(wrapper).element.open).toBe(false)
    wrapper.unmount()
  })

  it('Einstellungen einer festen klappen in der Gruppe auf und melden Kennung, Schlüssel und Wert nach oben', async () => {
    const wrapper = show([fixed('board'), withSettings])
    const button = group(wrapper).get('[data-extension="costs"] button[aria-expanded]')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    await group(wrapper).get('input[name="costs.budget"]').setValue('150')
    expect(wrapper.emitted('setting')).toEqual([['costs', 'budget', 150]])
    await button.trigger('click')
    expect(group(wrapper).find('.extension-settings-block').exists()).toBe(false)
    wrapper.unmount()
  })

  it('`expand` auf eine feste klappt auch die Gruppe auf, auf eine schaltbare nicht; jede Anfrage gilt neu', async () => {
    const wrapper = show([withSettings, monitor])
    await wrapper.setProps({ expand: { id: 'monitor' } })
    expect(group(wrapper).element.open).toBe(false)
    await wrapper.setProps({ expand: { id: 'costs' } })
    expect(group(wrapper).element.open).toBe(true)
    expect(group(wrapper).find('.extension-settings-block').exists()).toBe(true)
    await group(wrapper).get('summary').trigger('click')
    await wrapper.setProps({ expand: { id: 'costs' } })
    expect(group(wrapper).element.open).toBe(true)
    wrapper.unmount()
  })

  it('die Überschrift ist ein `summary` ohne eigenen `tabindex`, ein Klick öffnet; offen hat keine Zeile ohne Einstellungen einen Halt', async () => {
    const wrapper = show([fixed('board')])
    const toggle = group(wrapper).get('summary')
    expect(group(wrapper).element.firstElementChild).toBe(toggle.element)
    expect(toggle.attributes('tabindex')).toBeUndefined()
    // Tab und Enter kennt happy-dom am `summary` nicht; die Tasten prüft die Journey „Tab erreicht „Immer an““ in
    // tests/e2e/jobs/16-minimap-einstellen/erweiterung-abschalten.e2e.mjs.
    await toggle.trigger('click')
    expect(group(wrapper).element.open).toBe(true)
    expect(group(wrapper).findAll('button, input, a, [tabindex]')).toHaveLength(0)
    wrapper.unmount()
  })

  // Zeichen und Vorgelesenes zeigt erst die App; hier steht, dass die Regeln das `summary` treffen (Entscheidung 136).
  it('ein Dreieck zeigt vor der Überschrift, ob die Gruppe offen oder zu ist, und wird nicht vorgelesen', async () => {
    const { wrapper } = mountWithApp(SettingsExtensions, {
      props: { entries: [fixed('board')] },
      attach: true
    })
    const removeStyle = applyScopedStyle(FixedExtensions, source)
    const toggle = group(wrapper).get('summary')
    const signs = () =>
      [...document.styleSheets]
        .flatMap((sheet) => [...sheet.cssRules])
        .map((rule) => rule.cssText)
        .filter((text) => text.includes('::marker'))
        .filter((text) => toggle.element.matches(text.slice(0, text.indexOf('::marker'))))
        .map((text) => /disclosure-(?:closed|open)(?=\).*\/ (?:''|"");)/.exec(text)?.[0])
    // Als `flex` hätte das `summary` kein Zeichen.
    expect(getComputedStyle(toggle.element).display).toBe('list-item')
    expect(signs()).toEqual(['disclosure-closed'])
    await toggle.trigger('click')
    expect(signs().at(-1)).toBe('disclosure-open')
    removeStyle()
    wrapper.unmount()
  })
})

describe('Gruppe „Immer an“ in Einstellungen › Erweiterungen (oberflaechen-architektur/26)', () => {
  it('nennt 16 feste, „Fenster“ und „Einrichtung“ sind keine Erweiterungen', async () => {
    const { wrapper } = mountWithApp(SettingsExtensionsGroup)
    await flushPromises()
    expect(heading(wrapper)).toBe('Immer an 16')
    const names = group(wrapper)
      .findAll('.name')
      .map((name) => name.text())
    expect(names).toHaveLength(16)
    expect(names).toEqual(expect.arrayContaining(['Git', 'Sessions', 'Feature Backlog', 'Arbeitsstände', 'Konten']))
    expect(wrapper.text()).not.toMatch(/Fenster|Einrichtung/)
    wrapper.unmount()
  })

  it('Englisch: „Always on 16“, bei einem fehlgeschlagenen Start „1 failed“', async () => {
    const api = createFakeApi()
    api.answer(contract.app.pluginFailures, () => [{ id: 'sessions', reason: 'load-failed' }])
    const { wrapper } = mountWithApp(SettingsExtensionsGroup, { api, language: 'en' })
    await flushPromises()
    expect(heading(wrapper)).toBe('Always on 16 · 1 failed')
    expect(group(wrapper).element.open).toBe(true)
    expect(group(wrapper).get('[data-extension="sessions"] .state').text()).toBe('failed · does not load')
    wrapper.unmount()
  })
})
