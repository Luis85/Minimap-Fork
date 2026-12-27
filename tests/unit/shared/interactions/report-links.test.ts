/** Worauf ein Bericht verweisen kann (remote-control/143). */
import { describe, expect, it } from 'vitest'
import { linkParts, linksIn } from '@src/shared/interactions/report-links'

const linked = (text: string) => linkParts(text).flatMap(({ text: part, link }) => (link ? [[part, link]] : []))

describe('Verweise im Bericht', () => {
  it('erkennt Pull Requests und Tickets, auch mit ihrem Pfad', () => {
    const path = '.scratch/remote-control/issues/143-berichte-oeffnen.md'
    expect(linked(`#372: remote-control/143, ${path}.`)).toEqual([
      ['#372', { pull: 372 }],
      ['remote-control/143', { area: 'remote-control', number: '143' }],
      [path, { area: 'remote-control', number: '143' }]
    ])
  })

  it.each([
    'https://example.org/issues/12',
    'https://example.org/remote-control/143',
    '../remote-control/143',
    '/etc/remote-control/143',
    '.scratch/../geheim/issues/12-x.md',
    'src/shared/12-x.md',
    'Farbe #a1b2c3',
    'remote-control/143/mehr',
    'Seite#12'
  ])('lässt „%s“ Text', (text) => {
    expect(linked(text)).toEqual([])
  })

  it('erkennt die Adresse eines Pull Requests bei GitHub und ein Ticket ohne Bereich', () => {
    const repository = 'https://github.com/Kim/shop.app'
    expect(linked(`Siehe (${repository}/pull/372), Ticket 143 und ticket 7.`)).toEqual([
      [`${repository}/pull/372`, { pull: 372, repository }],
      ['Ticket 143', { number: '143' }],
      ['ticket 7', { number: '7' }]
    ])
  })

  it.each([
    'https://github.com/kim/shop/pull/372/files',
    'https://github.com/kim/shop/pull/372#issuecomment-1',
    'https://github.com/kim/shop/issues/372',
    'http://github.com/kim/shop/pull/372',
    'https://github.com.example.org/kim/shop/pull/372',
    'Tickets 143',
    'Supportticket 143'
  ])('lässt „%s“ Text', (text) => {
    expect(linked(text)).toEqual([])
  })

  it('behält den Text dazwischen', () => {
    const text = 'Erst #1, dann a/2 und Schluss'
    expect(
      linkParts(text)
        .map((part) => part.text)
        .join('')
    ).toBe(text)
  })

  it('sammelt jede Stelle einmal aus Kurzfassung, Übersichten, Befunden und Prüfungen', () => {
    const links = linksIn({
      ...{ title: 'Stand', revision: 'r1', summary: '#1 und #1' },
      tables: [
        {
          ...{ id: 't', title: 'Offen' },
          columns: [{ key: 'k', label: 'Ticket', kind: 'text' }],
          rows: [{ rowId: 'z', cells: ['a/2'] }]
        }
      ],
      findings: [{ id: 'f', text: 'a/3', unverified: true, next: 'a/4' }],
      checks: [{ id: 'c', requirement: 'a/5' }]
    })
    expect([...links.keys()].sort()).toEqual(['#1', 'a/2', 'a/3', 'a/4', 'a/5'])
  })
})
