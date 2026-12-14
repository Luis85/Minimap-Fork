import { describe, expect, it } from 'vitest'
import { headingLink, type HeadingView } from '@src/renderer/src/frame/sidebar-heading'

const at = (kind: string, more: Partial<HeadingView> = {}): HeadingView => ({ kind, sessionOpen: false, ...more })

describe('Kopfzeile der Seitenleiste: Name als Weg zur Übersicht (app-rahmen/66, Entscheidung 12)', () => {
  it.each(['workspace', 'explorer', 'worktrees'] as const)(
    '„%s“ hat keine Übersicht dort: Der Name bleibt Text',
    (area) => {
      expect(headingLink(area, at('grid'))).toBeUndefined()
      expect(headingLink(area, at('open', { sessionOpen: true }))).toBeUndefined()
    }
  )

  it('Sessions: im Raster aktuell, mit offener Session der Pfeil zurück', () => {
    expect(headingLink('sessions', at('grid'))).toEqual({ current: true, back: false })
    expect(headingLink('sessions', at('open', { sessionOpen: true }))).toEqual({ current: false, back: true })
    expect(headingLink('sessions', at('detail', { sessionOpen: true }))).toEqual({ current: false, back: true })
    expect(headingLink('sessions', at('starting', { sessionOpen: true }))).toEqual({ current: false, back: true })
    // Eine Anordnung nur mit Dateien zeigt keine Session.
    expect(headingLink('sessions', at('open'))).toEqual({ current: false, back: false })
    expect(headingLink('sessions', at('worktree'))).toEqual({ current: false, back: false })
  })

  it('Feature Backlog: die Liste ist die Übersicht, Board und Epic sind ein offener Eintrag', () => {
    expect(headingLink('features', at('features'))).toEqual({ current: true, back: false })
    expect(headingLink('features', at('features', { epic: 'e1' }))).toEqual({ current: false, back: true })
    expect(headingLink('features', at('board'))).toEqual({ current: false, back: true })
    expect(headingLink('features', at('grid'))).toEqual({ current: false, back: false })
  })

  it('Inbox: Liste und Nachricht auf einer Seite, nie ein Pfeil', () => {
    expect(headingLink('inbox', at('inbox'))).toEqual({ current: true, back: false })
    expect(headingLink('inbox', at('grid'))).toEqual({ current: false, back: false })
  })

  it('Workflows: die Bibliothek ist die Übersicht, Lauf, gewählter und neuer Workflow ein offener Eintrag', () => {
    expect(headingLink('workflows', at('workflows'))).toEqual({ current: true, back: false })
    expect(headingLink('workflows', at('workflows', { run: 'r1' }))).toEqual({ current: false, back: true })
    expect(headingLink('workflows', at('workflows', { definition: 'd.json' }))).toEqual({ current: false, back: true })
    expect(headingLink('workflows', at('workflows', { create: true }))).toEqual({ current: false, back: true })
    expect(headingLink('workflows', at('inbox'))).toEqual({ current: false, back: false })
  })

  it('Studio: aktuell auf seiner Seite, ohne Pfeil (Spec, Offen)', () => {
    expect(headingLink('studio', at('studio'))).toEqual({ current: true, back: false })
    expect(headingLink('studio', at('grid'))).toEqual({ current: false, back: false })
  })
})
