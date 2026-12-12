import { describe, expect, it } from 'vitest'
import { hasPageFilter, isSimplePage, pageOf, pageResolves, type PageFacts } from '@src/renderer/src/frame/pages'

/** Das Register der Seiten (technik/178). */

const facts: PageFacts = { featureExists: (id) => id === 'f', epicExists: (id) => id === 'e' }

describe('pages', () => {
  it('kennt die Seiten, nicht Raster, Anordnung und Start', () => {
    expect(pageOf({ kind: 'archive' })).toBe('archive')
    expect(pageOf({ kind: 'board' })).toBe('board')
    expect(pageOf({ kind: 'grid' })).toBeUndefined()
    expect(pageOf({ kind: 'open' })).toBeUndefined()
    expect(isSimplePage('ended')).toBe(true)
    expect(isSimplePage('features')).toBe(false)
    expect(isSimplePage(undefined)).toBe(false)
  })

  it('Zurück und Vor zeigen eine Seite nur, solange es Feature und Epic gibt', () => {
    expect(pageResolves({ kind: 'archive' }, facts)).toBe(true)
    expect(pageResolves({ kind: 'grid' }, facts)).toBe(true)
    expect(pageResolves({ kind: 'features' }, facts)).toBe(true)
    expect(pageResolves({ kind: 'features', epic: 'weg' }, facts)).toBe(false)
    expect(pageResolves({ kind: 'board', feature: 'f', epic: 'e' }, facts)).toBe(true)
    expect(pageResolves({ kind: 'board', feature: 'weg' }, facts)).toBe(false)
    expect(pageResolves({ kind: 'board' }, facts)).toBe(false)
  })
})

describe('Seiten mit eigenem Filter (suche/07, Q13)', () => {
  it('Board, Feature Backlog und Inbox haben einen Filter, die anderen Seiten und das Raster nicht', () => {
    expect((['board', 'features', 'inbox'] as const).every(hasPageFilter)).toBe(true)
    expect(hasPageFilter('archive')).toBe(false)
    expect(hasPageFilter('ended')).toBe(false)
    expect(hasPageFilter(undefined)).toBe(false)
  })
})
