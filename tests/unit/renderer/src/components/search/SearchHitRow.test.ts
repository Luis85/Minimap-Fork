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
    expect(wrapper.find('.search-glyph svg.ui-icon').exists()).toBe(true)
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
    expect(session.get('.search-glyph .status-dot').classes()).toContain('status-running')
    expect(session.get('.state').text()).toBe('läuft')
    expect(session.get('.context').text()).toBe('Suche')
    const file = mountWithApp(SearchHitRow, { props: { hit: hit({ glyph: { file: 'App.vue' } }) } }).wrapper
    expect(file.find('.search-glyph .status-dot').exists()).toBe(false)
    expect(file.find('.search-glyph').element.children).toHaveLength(1)
  })

  it('eine Fundstelle: zu sehen nur die Zeilennummer, für Screenreader „Zeile …“ daneben; beim Chat „Nachricht …“', () => {
    const line = mountWithApp(SearchHitRow, {
      props: { hit: hit({ source: 'text', line: 4, parts: [{ text: 'am Himmel', match: false }] }) }
    }).wrapper
    expect(line.get('.line-number').text()).toBe('4')
    expect(line.get('.line-number').attributes('aria-hidden')).toBe('true')
    expect(line.get('.visually-hidden').text()).toBe('Zeile 4')
    expect(line.get('.visually-hidden').element.closest('.line-number')).toBeNull()
    expect(line.get('.snippet').text()).toBe('am Himmel')
    expect(line.find('.search-glyph').exists()).toBe(false)
    const chat = mountWithApp(SearchHitRow, { props: { hit: hit({ source: 'chat-text', line: 2 }) } }).wrapper
    expect(chat.get('.visually-hidden').text()).toBe('Nachricht 2')
  })

  it('ein Ticket: die Nummer eigens vor dem Titel, markiert, wenn die Eingabe sie traf', () => {
    const ticket = mountWithApp(SearchHitRow, {
      props: {
        hit: hit({ source: 'tickets', number: { text: '#42', match: true }, parts: [{ text: 'Ziel', match: false }] })
      }
    }).wrapper
    expect(ticket.get('.name').text()).toBe('#42 Ziel')
    expect(ticket.get('.name .number mark').text()).toBe('#42')
  })

  it('„Alle …“ unter einer gekürzten Gruppe nennt den Reiter', () => {
    const more = mountWithApp(SearchHitRow, {
      props: { hit: hit({ source: 'sessions', parts: [], icon: 'arrow', more: 'sessions' }) }
    }).wrapper
    expect(more.get('.label').text()).toBe('Alle Sessions')
  })
})
