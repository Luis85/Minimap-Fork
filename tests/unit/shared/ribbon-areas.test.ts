import { describe, expect, it } from 'vitest'
import { appMenuCommands } from '@src/shared/app-menu-commands'
import { isRibbonArea, isSidebarTab, ribbonAreas, RIBBON_AREAS, SIDEBAR_TABS } from '@src/shared/ribbon-areas'

describe('Ribbon-Bereiche als Modell (app-rahmen/64)', () => {
  it('nennt die acht Bereiche in der Reihenfolge des Ribbons (Entscheidung 2)', () => {
    expect(ribbonAreas.map(({ id }) => id)).toEqual([
      'workspace',
      'sessions',
      'features',
      'inbox',
      'workflows',
      'explorer',
      'worktrees',
      'studio'
    ])
    expect(RIBBON_AREAS).toEqual(ribbonAreas.map(({ id }) => id))
  })

  it('eine Übersichtsseite haben alle außer Dateien und Worktrees', () => {
    expect(ribbonAreas.filter(({ overview }) => overview).map(({ id }) => id)).toEqual([
      'workspace',
      'sessions',
      'features',
      'inbox',
      'workflows',
      'studio'
    ])
  })

  it('je Bereich ein Befehl unter „Gehe zu“; Dateien, Sessions und Feature Backlog behalten ihre IDs (Entscheidung 14)', () => {
    expect(Object.fromEntries(ribbonAreas.map(({ id, command }) => [id, command]))).toEqual({
      workspace: 'go-workspace',
      sessions: 'go-sessions',
      features: 'go-features',
      inbox: 'go-inbox',
      workflows: 'go-workflows',
      explorer: 'go-explorer',
      worktrees: 'go-worktrees',
      studio: 'go-studio'
    })
    for (const { command } of ribbonAreas) expect(appMenuCommands[command].menu).toBe('go')
  })

  it('die alten Reiter sind Ribbon-Bereiche mit derselben ID', () => {
    expect(SIDEBAR_TABS).toEqual(['explorer', 'sessions', 'worktrees', 'studio'])
    expect(SIDEBAR_TABS.every(isRibbonArea)).toBe(true)
    expect(RIBBON_AREAS.filter(isSidebarTab)).toEqual(['sessions', 'explorer', 'worktrees', 'studio'])
    expect(isRibbonArea('nextNeedsYou')).toBe(false)
  })
})
