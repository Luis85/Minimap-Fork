import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import SearchGroupHead from '@src/renderer/src/components/search/SearchGroupHead.vue'

describe('SearchGroupHead (suche/02, suche/06)', () => {
  it('eine Gruppe mit Namen zeigt nur ihn', () => {
    const { wrapper } = mountWithApp(SearchGroupHead, {
      props: { group: { id: 'sessions', hits: [] }, name: 'Sessions' }
    })
    expect(wrapper.get('.group-head').attributes('id')).toBe('app-search-group-sessions')
    expect(wrapper.text()).toBe('Sessions')
    expect(wrapper.classes()).not.toContain('file')
  })

  it('ein Kopf einer Datei zeigt ihr Symbol, Namen und Ordner', () => {
    const head = {
      key: 'src/a.ts',
      parts: [{ text: 'a.ts', match: false }],
      icon: 'file' as const,
      glyph: { file: 'a.ts' },
      context: 'src'
    }
    const { wrapper } = mountWithApp(SearchGroupHead, { props: { group: { id: 'in-0', hits: [], head }, name: '' } })
    expect(wrapper.classes()).toContain('file')
    expect(wrapper.get('.head-name').text()).toBe('a.ts')
    expect(wrapper.get('.folder').text()).toBe('src')
    expect(wrapper.find('.search-glyph svg.file-glyph').exists()).toBe(true)
    expect(wrapper.find('.search-glyph svg.ui-icon').exists()).toBe(false)
  })

  it('ein Kopf ohne Datei (Ticket, Chat) zeigt sein Symbol statt des Dateisymbols, ohne Ordner', () => {
    const head = { key: 'chat:x', parts: [{ text: 'Polarlicht', match: false }], icon: 'chat' as const }
    const { wrapper } = mountWithApp(SearchGroupHead, { props: { group: { id: 'in-1', hits: [], head }, name: '' } })
    expect(wrapper.get('.head-name').text()).toBe('Polarlicht')
    expect(wrapper.find('.folder').exists()).toBe(false)
    expect(wrapper.get('.search-glyph').element.children).toHaveLength(1)
    expect(wrapper.get('.search-glyph svg').classes()).toContain('ui-icon')
    expect(wrapper.find('.file-glyph').exists()).toBe(false)
  })
})
