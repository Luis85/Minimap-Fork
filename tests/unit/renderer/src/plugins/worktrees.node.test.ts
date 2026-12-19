import { describe, expect, it } from 'vitest'
import { rendererPlugins } from '@src/renderer/src/plugins'
import { slotsOf } from '@src/renderer/src/plugins/define'
import { worktreesRenderer } from '@src/renderer/src/plugins/worktrees'

describe('Renderer-Teil der Worktrees (erweiterungen/08)', () => {
  it('steht in der Liste, ohne eigene Seite und ohne Befehle des Fensters', () => {
    expect(Object.values(rendererPlugins)).toContain(worktreesRenderer)
    expect(worktreesRenderer.pages).toEqual({})
    expect('commands' in worktreesRenderer).toBe(false)
  })

  it('trägt in die Behälter des Rahmens bei: Liste, Zahl, Suche, Rückfragen, Hinweise am Ticket, Ansicht', () => {
    expect(Object.keys(worktreesRenderer.sidebarLists ?? {})).toEqual(['worktrees'])
    expect(Object.keys(worktreesRenderer.ribbonCount ?? {})).toEqual(['worktrees'])
    expect(worktreesRenderer.searchSources).toBeTypeOf('function')
    expect(worktreesRenderer.dialogs).toHaveLength(1)
    expect(worktreesRenderer.ticketHints).toHaveLength(1)
    expect(worktreesRenderer.worktreeView).toEqual({ top: expect.anything(), below: expect.anything() })
  })

  it('ohne die Erweiterung sind Rückfragen, Hinweise und Ansicht leer', () => {
    const others = Object.values(rendererPlugins).filter((part) => part !== worktreesRenderer)
    const slots = slotsOf(others)
    expect(slots.dialogs).toEqual([])
    expect(slots.ticketHints).toEqual([])
    expect(slots.worktreeView).toBeUndefined()
    expect(slots.sidebarLists.map(([area]) => area)).not.toContain('worktrees')
    expect(slotsOf(Object.values(rendererPlugins)).worktreeView).toBe(worktreesRenderer.worktreeView)
  })
})
