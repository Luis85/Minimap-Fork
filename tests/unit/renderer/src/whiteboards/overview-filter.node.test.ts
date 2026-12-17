import { describe, expect, it } from 'vitest'
import { matchesQuery, overviewResult } from '@src/renderer/src/whiteboards/overview-filter'

/** Suche und Ansicht der Übersicht (whiteboards/03). */

const boards = [
  { name: 'Release-Plan', archived: false },
  { name: 'Retro', archived: false, group: 'g1' },
  { name: 'Release alt', archived: true },
  { name: 'Skizze', archived: false }
]

const names = (result: ReturnType<typeof overviewResult>) =>
  result.kind === 'boards' ? result.boards.map((board) => board.name) : result.kind

describe('overviewResult', () => {
  it('zeigt in „Alle“ ohne Suche jedes Board ohne Archiv, in der Reihenfolge der Bibliothek', () => {
    expect(names(overviewResult(boards, { query: '', view: 'all' }))).toEqual(['Release-Plan', 'Retro', 'Skizze'])
  })

  it('„Ohne Gruppe“ lässt Boards mit Gruppe weg', () => {
    expect(names(overviewResult(boards, { query: '', view: 'ungrouped' }))).toEqual(['Release-Plan', 'Skizze'])
  })

  it('Suche und Ansicht wirken zusammen', () => {
    expect(names(overviewResult(boards, { query: 're', view: 'all' }))).toEqual(['Release-Plan', 'Retro'])
    expect(names(overviewResult(boards, { query: 're', view: 'ungrouped' }))).toEqual(['Release-Plan'])
  })

  it('leerer Bereich und kein Treffer sind unterscheidbar', () => {
    expect(overviewResult([], { query: '', view: 'all' }).kind).toBe('empty')
    expect(overviewResult([], { query: 'x', view: 'all' }).kind).toBe('empty')
    expect(overviewResult(boards, { query: 'xyz', view: 'all' }).kind).toBe('noMatch')
    expect(overviewResult([{ name: 'A', archived: false, group: 'g' }], { query: '', view: 'ungrouped' }).kind).toBe(
      'noMatch'
    )
  })

  it('nur archivierte Boards gelten als leer', () => {
    expect(overviewResult([{ name: 'Alt', archived: true }], { query: '', view: 'all' }).kind).toBe('empty')
  })
})

describe('matchesQuery', () => {
  it('ohne Rücksicht auf Groß- und Kleinschreibung und Leerraum am Rand', () => {
    expect(matchesQuery('Release-Plan', '  PLAN ')).toBe(true)
    expect(matchesQuery('Release-Plan', '')).toBe(true)
    expect(matchesQuery('Release-Plan', 'Retro')).toBe(false)
  })
})
