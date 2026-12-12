import { describe, expect, it, vi } from 'vitest'
import type { RecentItem } from '@src/shared/recent-items'
import {
  openRecent,
  openedViaSearch,
  recentGroups,
  type RecentLookup,
  type RecentOpeners
} from '@src/renderer/src/search/sources/recent'

const item = (kind: RecentItem['kind'], id: string, openedAt: number): RecentItem => ({ kind, id, openedAt })

/** Lebend sind Session s1, Ticket 05 (Feature „Suche“), Feature suche und Chat c1. */
const lookup: RecentLookup = {
  session: (id) =>
    id === 's1'
      ? { title: 'Suche bauen', dot: 'status-working', word: 'arbeitet', tone: 'status-working', faded: false }
      : undefined,
  ticket: (path) =>
    path === '.scratch/suche/issues/05.md' ? { title: 'Zuletzt verwendet', context: 'Suche', faded: false } : undefined,
  feature: (id) => (id === 'suche' ? { title: 'Suche' } : undefined),
  chat: (id) => (id === 'c1' ? { title: 'Rückfrage', faded: true } : undefined)
}

describe('recentGroups (suche/05)', () => {
  it('ordnet je Kategorie in fester Folge, das Neueste zuerst, Verschwundenes fällt still weg', () => {
    const groups = recentGroups(
      [
        item('file', 'docs/a.md', 1),
        item('session', 'weg', 9),
        item('chat', 'c1', 2),
        item('feature', 'suche', 3),
        item('ticket', '.scratch/suche/issues/05.md', 4),
        item('session', 's1', 5),
        item('action', 'save', 8),
        item('file', 'README.md', 6)
      ],
      lookup
    )
    expect(groups.map(({ id, hits }) => [id, hits.map(({ id: hit }) => hit)])).toEqual([
      ['sessions', ['s1']],
      ['tickets', ['.scratch/suche/issues/05.md', 'feature:suche']],
      ['files', ['README.md', 'docs/a.md']],
      ['chats', ['c1']]
    ])
  })

  it('zeigt Treffer wie die Quellen: Punkt und Wort der Session, Datei mit Ordner, Ticket mit Feature', () => {
    const [sessions, tickets, files, chats] = recentGroups(
      [
        item('session', 's1', 4),
        item('ticket', '.scratch/suche/issues/05.md', 3),
        item('file', 'docs/a.md', 2),
        item('chat', 'c1', 1)
      ],
      lookup
    )
    expect(sessions!.hits[0]).toMatchObject({
      source: 'sessions',
      parts: [{ text: 'Suche bauen', match: false }],
      glyph: { dot: 'status-working' },
      status: { word: 'arbeitet', tone: 'status-working' },
      beside: true,
      faded: false
    })
    expect(tickets!.hits[0]).toMatchObject({ source: 'tickets', icon: 'list', context: 'Suche' })
    expect(files!.hits[0]).toMatchObject({
      source: 'files',
      parts: [{ text: 'a.md', match: false }],
      glyph: { file: 'a.md' },
      context: 'docs',
      beside: true
    })
    expect(chats!.hits[0]).toMatchObject({ source: 'chats', faded: true })
  })

  it('zeigt höchstens fünf je Kategorie und keine leere Gruppe', () => {
    const files = Array.from({ length: 8 }, (_, index) => item('file', `${index}.md`, index))
    const groups = recentGroups(files, lookup)
    expect(groups).toHaveLength(1)
    expect(groups[0]!.hits.map(({ id }) => id)).toEqual(['7.md', '6.md', '5.md', '4.md', '3.md'])
    expect(recentGroups([], lookup)).toEqual([])
  })
})

describe('openRecent', () => {
  it('öffnet je Art, Sessions und Dateien auch daneben', () => {
    const open: RecentOpeners = {
      session: vi.fn(),
      ticket: vi.fn(),
      feature: vi.fn(),
      file: vi.fn(),
      chat: vi.fn()
    }
    const groups = recentGroups(
      [
        item('session', 's1', 5),
        item('ticket', '.scratch/suche/issues/05.md', 4),
        item('feature', 'suche', 3),
        item('file', 'a.md', 2),
        item('chat', 'c1', 1)
      ],
      lookup
    )
    for (const hit of groups.flatMap(({ hits }) => hits)) openRecent(hit, 'beside', open)
    expect(open.session).toHaveBeenCalledWith('s1', 'beside')
    expect(open.ticket).toHaveBeenCalledWith('.scratch/suche/issues/05.md')
    expect(open.feature).toHaveBeenCalledWith('suche')
    expect(open.file).toHaveBeenCalledWith('a.md', 'beside')
    expect(open.chat).toHaveBeenCalledWith('c1')
  })
})

describe('openedViaSearch', () => {
  it('zählt Aktionen und Chats; den Rest melden die Stores selbst', () => {
    expect(openedViaSearch({ source: 'actions', id: 'save' })).toEqual({ kind: 'action', id: 'save' })
    expect(openedViaSearch({ source: 'chats', id: 'c1' })).toEqual({ kind: 'chat', id: 'c1' })
    expect(openedViaSearch({ source: 'files', id: 'a.md' })).toBeUndefined()
  })
})
