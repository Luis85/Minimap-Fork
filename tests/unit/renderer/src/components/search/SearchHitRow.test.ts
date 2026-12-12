import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import SearchHitRow from '@src/renderer/src/components/search/SearchHitRow.vue'
import type { SearchHit } from '@src/renderer/src/search/app-search'

const hit = (fields: Partial<SearchHit>): SearchHit => ({
  id: 'x',
  source: 'actions',
  parts: [
    { text: 'Neue ', match: false },
    { text: 'Sess', match: true },
    { text: 'ion', match: false }
  ],
  icon: 'plus',
  ...fields
})

describe('SearchHitRow (suche/02, Q7)', () => {
  it('Symbol, Titel mit Markierung, rechts das Kürzel', () => {
    const { wrapper } = mountWithApp(SearchHitRow, { props: { hit: hit({ keys: 'Ctrl+N', context: 'nie' }) } })
    expect(wrapper.find('.glyph svg.ui-icon').exists()).toBe(true)
    expect(wrapper.get('.name').text()).toBe('Neue Session')
    expect(wrapper.get('mark').text()).toBe('Sess')
    expect(wrapper.get('kbd.key-hint').text()).toBe('Ctrl+N')
    expect(wrapper.find('.context').exists()).toBe(false)
  })

  it('Statuswort und Kontext; statt des Symbols ein Punkt oder das Symbol einer Datei', () => {
    const session = mountWithApp(SearchHitRow, {
      props: {
        hit: hit({
          glyph: { dot: 'status-running' },
          status: { word: 'läuft', tone: 'status-running' },
          context: 'Suche'
        })
      }
    }).wrapper
    expect(session.get('.glyph .status-dot').classes()).toContain('status-running')
    expect(session.get('.state').text()).toBe('läuft')
    expect(session.get('.context').text()).toBe('Suche')
    const file = mountWithApp(SearchHitRow, { props: { hit: hit({ glyph: { file: 'App.vue' } }) } }).wrapper
    expect(file.find('.glyph .status-dot').exists()).toBe(false)
    expect(file.find('.glyph').element.children).toHaveLength(1)
  })
})
