import { afterEach, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { h } from 'vue'
import { mountWithApp } from '@tests/unit/mount'
import SettingsRow from '@src/renderer/src/components/settings/SettingsRow.vue'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

function row(props: Record<string, unknown>, control = () => h('input', { type: 'checkbox' }), language: 'de' | 'en' = 'de') {
  const { wrapper } = mountWithApp(SettingsRow, {
    props: { label: 'Automatisch speichern', setting: 'auto-save', ...props } as never,
    slots: { default: control },
    language
  })
  mounted = wrapper
  return wrapper
}

describe('SettingsRow: die Zeile der Seite Einstellungen (app-rahmen/84, Entscheidungen 2 und 16)', () => {
  it('Beschriftung links, Bedienelement rechts; mit einem Bedienelement ein label mit der Kennung des Filters', () => {
    const wrapper = row({})
    const root = wrapper.get('label.settings-row')
    expect(root.attributes('data-setting')).toBe('auto-save')
    expect(root.get('.settings-row-label').text()).toBe('Automatisch speichern')
    expect(root.find('.settings-row-control input[type=checkbox]').exists()).toBe(true)
    expect(root.find('.settings-row-scope').exists()).toBe(false)
  })

  it('mit mehreren Bedienelementen eine Gruppe, benannt nach der Beschriftung', () => {
    const wrapper = row({ group: true, label: 'Ribbon', setting: 'ribbon' }, () => [h('button'), h('button')])
    const root = wrapper.get('div.settings-row')
    expect(root.attributes('role')).toBe('group')
    const name = root.get(`#${root.attributes('aria-labelledby')}`)
    expect(name.text()).toBe('Ribbon')
  })

  it('die Geltung als Wort unter der Beschriftung, deutsch und englisch', () => {
    expect(row({ scope: 'folder' }).get('.settings-row-scope').text()).toBe('Dieser Ordner')
    mounted?.unmount()
    expect(row({ scope: 'all' }, undefined, 'en').get('.settings-row-scope').text()).toBe('All folders')
  })

  it('das CSS: 44 px hoch, Bedienelement rechts; schmal unter 520 px gestapelt, ein Haken bleibt neben seiner Beschriftung', () => {
    const css = readFileSync('src/renderer/src/components/settings/settings-page.css', 'utf8')
    const rule = (selector: string, from = css) => {
      const start = from.indexOf(`${selector} {`)
      return start < 0 ? '' : from.slice(start, from.indexOf('}', start))
    }
    expect(rule('.settings-row')).toContain('min-height: 44px')
    expect(rule('.settings-row')).toContain('justify-content: space-between')
    expect(rule('.settings-row-control')).toContain('justify-content: flex-end')
    const narrow = css.slice(css.indexOf('@container settings (max-width: 520px)'))
    expect(rule('  .settings-row', narrow)).toContain('flex-direction: column')
    expect(narrow).toMatch(/\.settings-row:has\(> \.settings-row-control > input\[type='checkbox'\]:only-child\)/)
    expect(narrow).toMatch(/flex-direction: row;\s+align-items: center;/)
  })
})
