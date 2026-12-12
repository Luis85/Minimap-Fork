import { describe, expect, it } from 'vitest'
import {
  cycleTab,
  emptyGroups,
  flatHits,
  groupResults,
  parseQuery,
  SEARCH_TABS,
  sourcesFor,
  START_TABS,
  tabsFor,
  withTab,
  type SearchHit,
  type SourceId
} from '@src/renderer/src/search/app-search'

const hit = (source: SourceId, id: string): SearchHit => ({
  id,
  source,
  parts: [{ text: id, match: false }],
  icon: 'arrow'
})
const many = (source: SourceId, count: number): SearchHit[] =>
  Array.from({ length: count }, (_, index) => hit(source, `${source}-${index}`))
const source = (id: SourceId) => ({ id, search: () => [], open: () => {} })

describe('Reiter und Präfixe (suche/02, Q12, Q25, Q26)', () => {
  it('in einem Ordner alle Reiter, auf der Startseite nur „Alle“ und „Aktionen“', () => {
    expect(tabsFor(true)).toEqual(['all', 'sessions', 'actions', 'tickets', 'files', 'chats', 'text'])
    expect(tabsFor(true)).toEqual(SEARCH_TABS)
    expect(tabsFor(false)).toEqual(['all', 'actions'])
    expect(tabsFor(false)).toEqual(START_TABS)
  })

  it('„>“ wechselt zu den Aktionen, „#“ zu den Tickets, der Rest ist die Eingabe', () => {
    const tabs = tabsFor(true)
    expect(parseQuery('>teil', 'all', tabs)).toEqual({ tab: 'actions', query: 'teil', prefix: '>' })
    expect(parseQuery('> neue ', 'sessions', tabs)).toEqual({ tab: 'actions', query: 'neue', prefix: '>' })
    expect(parseQuery('#42', 'all', tabs)).toEqual({ tab: 'tickets', query: '42', prefix: '#' })
    expect(parseQuery(' suche ', 'files', tabs)).toEqual({ tab: 'files', query: 'suche' })
  })

  it('ohne den Reiter des Präfixes bleibt das Zeichen Teil der Eingabe', () => {
    expect(parseQuery('#42', 'all', tabsFor(false))).toEqual({ tab: 'all', query: '#42' })
    expect(parseQuery('>zoom', 'all', tabsFor(false))).toEqual({ tab: 'actions', query: 'zoom', prefix: '>' })
  })

  it('ein gewählter Reiter nimmt das Präfix aus der Eingabe', () => {
    expect(withTab('>teil', 'tickets', tabsFor(true))).toEqual({ input: 'teil', tab: 'tickets' })
    expect(withTab('# 42', 'all', tabsFor(true))).toEqual({ input: '42', tab: 'all' })
    expect(withTab('suche', 'files', tabsFor(true))).toEqual({ input: 'suche', tab: 'files' })
  })

  it('Strg+Tab geht rundum weiter, Strg+Umschalt+Tab zurück, ab dem sichtbaren Reiter', () => {
    const tabs = tabsFor(true)
    expect(cycleTab(tabs, 'all', 1)).toBe('sessions')
    expect(cycleTab(tabs, 'text', 1)).toBe('all')
    expect(cycleTab(tabs, 'all', -1)).toBe('text')
    expect(cycleTab(tabsFor(false), 'actions', 1)).toBe('all')
    // Ein Reiter, den es hier nicht gibt, zählt wie „Alle“.
    expect(cycleTab(tabsFor(false), 'files', 1)).toBe('actions')
  })
})

describe('Gruppen (suche/02, Q21, Q4)', () => {
  it('unter „Alle“ feste Folge, höchstens fünf je Gruppe, leere Gruppen entfallen', () => {
    const results = new Map<SourceId, SearchHit[]>([
      ['actions', many('actions', 2)],
      ['shells', many('shells', 1)],
      ['sessions', many('sessions', 7)],
      ['chats', []],
      ['files', many('files', 5)]
    ])
    const groups = groupResults('all', results)
    expect(groups.map(({ id, hits, more }) => [id, hits.length, more])).toEqual([
      ['sessions', 5, 'sessions'],
      ['files', 5, undefined],
      ['actions', 2, undefined],
      ['shells', 1, undefined]
    ])
  })

  it('Worktrees und Terminals haben keinen Reiter: Auch mit mehr als fünf führt kein Link weiter', () => {
    const groups = groupResults('all', new Map([['worktrees', many('worktrees', 8)]]))
    expect(groups).toEqual([{ id: 'worktrees', hits: many('worktrees', 5) }])
  })

  it('im Reiter alle Treffer seiner Quelle, ohne Grenze', () => {
    const results = new Map<SourceId, SearchHit[]>([
      ['sessions', many('sessions', 12)],
      ['actions', many('actions', 3)]
    ])
    expect(groupResults('sessions', results)).toEqual([{ id: 'sessions', hits: many('sessions', 12) }])
    expect(groupResults('chats', results)).toEqual([])
  })

  it('fragt unter „Alle“ die Quellen der Gruppen, im Reiter nur seine', () => {
    const sources = [source('text'), source('chat-text'), source('actions'), source('sessions'), source('shells')]
    expect(sourcesFor('all', sources).map(({ id }) => id)).toEqual(['actions', 'sessions', 'shells'])
    expect(sourcesFor('actions', sources).map(({ id }) => id)).toEqual(['actions'])
    // Die Nachrichten der Chats nur im Reiter „Text“, nicht unter „Alle“ (suche/08).
    expect(sourcesFor('text', sources).map(({ id }) => id)).toEqual(['text', 'chat-text'])
  })

  it('ohne Eingabe oben die Schnellaktionen, darunter, was zuletzt verwendet wurde', () => {
    const quick = many('actions', 3)
    expect(emptyGroups({ quick, recent: [] })).toEqual([{ id: 'quick', hits: quick }])
    const recent = [{ id: 'recent' as const, hits: many('files', 2) }]
    expect(emptyGroups({ quick: [], recent }).map(({ id }) => id)).toEqual(['recent'])
  })

  it('eine Liste für Pfeiltasten und `aria-activedescendant`: Gruppe für Gruppe', () => {
    const groups = groupResults(
      'all',
      new Map([
        ['actions', many('actions', 2)],
        ['sessions', many('sessions', 1)]
      ])
    )
    expect(flatHits(groups).map(({ id }) => id)).toEqual(['sessions-0', 'actions-0', 'actions-1'])
  })
})

describe('Gruppen im Reiter „Text“ (suche/06, Q22)', () => {
  it('gruppiert die Fundstellen je Datei in der Folge ihres ersten Treffers, ohne die Grenze unter „Alle“', () => {
    const head = (key: string) => ({ key, parts: [{ text: key, match: false }], icon: 'file' as const })
    const line = (key: string, id: string): SearchHit => ({ ...hit('text', id), line: 1, group: head(key) })
    const hits = [line('b.ts', 'b1'), line('a.ts', 'a1'), line('b.ts', 'b2'), ...many('text', 0)]
    expect(groupResults('text', new Map([['text', hits]]))).toEqual([
      { id: 'in-0', head: head('b.ts'), hits: [hits[0], hits[2]] },
      { id: 'in-1', head: head('a.ts'), hits: [hits[1]] }
    ])
  })

  it('die Chats vor den Dateien, gleich welche Quelle zuerst meldet (suche/08)', () => {
    const head = (key: string) => ({ key, parts: [{ text: key, match: false }], icon: 'file' as const })
    const file = { ...hit('text', 'f'), line: 1, group: head('a.ts') }
    const chat: SearchHit = { ...hit('chat-text', 'c'), line: 2, group: { ...head('chat:x'), icon: 'chat' } }
    const groups = groupResults(
      'text',
      new Map<SourceId, SearchHit[]>([
        ['text', [file]],
        ['chat-text', [chat]]
      ])
    )
    expect(groups.map(({ head: shown }) => shown?.key)).toEqual(['chat:x', 'a.ts'])
  })
})
