/**
 * Der Ribbon-Bereich der Worktrees im Rahmen (erweiterungen/08): Fälle aus den Tests des Kerns (Gehe zu, Ribbon,
 * Zähler, Kopfzeile der Seitenleiste), die den Bereich `worktrees` nennen. Sie gehören der Kern-Erweiterung, damit
 * der Kern ohne sie übersetzt (Probe „Entfernen“, erweiterungen/22).
 */
import { describe, expect, it, vi } from 'vitest'
import { appMenuKeys } from '@src/shared/app-menu-commands'
import { planGo, type GoState } from '@src/renderer/src/frame/go-commands'
import { chooseArea, followedArea } from '@src/renderer/src/frame/ribbon'
import { areaCounts, type CountSources } from '@src/renderer/src/frame/ribbon-counts'
import { headingLink, type HeadingView } from '@src/renderer/src/frame/sidebar-heading'
import { headingActions, type HeadingActionServices } from '@src/renderer/src/frame/sidebar-heading-actions'

const state = (): GoState => ({
  covered: false,
  hasLayout: true,
  multiplePanes: true,
  sessions: [],
  currentId: undefined,
  canOpen: () => true
})
const none: CountSources = { sessions: [], features: 0, runs: 0, panes: 0, prototypes: 0, openNotes: 0 }
const at = (kind: string, more: Partial<HeadingView> = {}): HeadingView => ({ kind, sessionOpen: false, ...more })

describe('Worktrees im Rahmen (erweiterungen/08)', () => {
  it('„Gehe zu › Worktrees“ wählt den Bereich mit dem Fokus in der Liste, ohne Kürzel', () => {
    expect(planGo('worktrees', state())).toEqual({ do: 'area', area: 'worktrees', overview: false, focus: true })
    expect(appMenuKeys('win32', 'go-worktrees')).toBe('')
    expect(appMenuKeys('darwin', 'go-worktrees')).toBe('')
    // Ein Dialog oder die Suche behält die Tastatur: nichts geschieht.
    expect(planGo('worktrees', { ...state(), covered: true })).toEqual({ do: 'nothing' })
  })

  it('der Bereich bleibt stehen, wenn die Seite wechselt; ein Klick zeigt ihn ohne Übersicht', () => {
    expect(followedArea('worktrees', 'workspace')).toBeUndefined()
    expect(chooseArea('worktrees', 'explorer')).toEqual({ do: 'show', area: 'worktrees', overview: false })
  })

  it('zählt als bloße Zahl über ihren Bereich', () => {
    // Die Worktrees zählen als Kern-Erweiterung über ihren Bereich, als bloße Zahl (erweiterungen/08).
    const counts = areaCounts({ ...none, panes: 3, prototypes: 4, plugins: { worktrees: { count: 2 } } })
    expect(counts.worktrees).toEqual({ text: '2', spoken: false })
  })

  it('in der Kopfzeile bleibt der Name Text, ohne Aktionen', () => {
    expect(headingLink('worktrees', at('grid'))).toBeUndefined()
    expect(headingLink('worktrees', at('open', { sessionOpen: true }))).toBeUndefined()
    const services: HeadingActionServices = {
      collapse: vi.fn(),
      addWorkspace: vi.fn(),
      newSessionDialog: vi.fn(),
      newFeature: vi.fn(),
      newWorkflow: vi.fn(),
      addPrototype: vi.fn(),
      canAddWorkspace: true,
      newSessionTitle: 'Neue Session',
      reviewing: false
    }
    expect(headingActions('worktrees', services).map(({ key }) => key)).toEqual([])
  })
})
