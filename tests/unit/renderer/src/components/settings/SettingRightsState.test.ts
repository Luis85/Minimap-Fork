import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import SettingRightsState from '@src/renderer/src/components/settings/SettingRightsState.vue'

const shown = (source: 'stored' | 'default' | 'strictest', language: 'de' | 'en' = 'de', effect = 'Server aus') => {
  const { wrapper } = mountWithApp(SettingRightsState, { props: { source, effect }, language })
  const state = { text: wrapper.text(), role: wrapper.find('[role=status]').exists() }
  wrapper.unmount()
  return state
}

describe('SettingRightsState: der strengste Wert als Wort (app-rahmen/119, E133)', () => {
  it('nennt den unlesbaren Wert und was darum gilt, deutsch und englisch', () => {
    expect(shown('strictest')).toEqual({ text: 'Nicht lesbar · Server aus', role: true })
    expect(shown('strictest', 'en', 'Server off').text).toBe('Unreadable · Server off')
  })

  it.each(['stored', 'default'] as const)('zeigt nichts, solange der Wert gilt (%s)', (source) => {
    expect(shown(source)).toEqual({ text: '', role: false })
  })
})
