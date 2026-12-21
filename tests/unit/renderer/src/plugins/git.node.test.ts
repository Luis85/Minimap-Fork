import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { rendererPlugins } from '@src/renderer/src/plugins'
import { slotsOf } from '@src/renderer/src/plugins/define'
import { gitRenderer } from '@src/renderer/src/plugins/git'
import { useDrawerStore } from '@src/renderer/src/stores/drawer'
import { useGitBarStore } from '@src/renderer/src/stores/git-bar'

describe('Renderer-Teil von Git (architecture/130)', () => {
  it('steht vorn in der Liste, ohne eigene Seite und ohne Befehle des Fensters', () => {
    expect(rendererPlugins[0]).toBe(gitRenderer)
    expect(gitRenderer.pages).toEqual({})
    expect(gitRenderer.commands).toEqual({})
  })

  it('trägt den Eintrag der Fußzeile vor den Wörtern der übrigen Erweiterungen bei', () => {
    expect(gitRenderer.statusItems).toHaveLength(1)
    expect(slotsOf(rendererPlugins).statusItems[0]).toBe(gitRenderer.statusItems?.[0])
  })

  it('die Git-Leiste steht in der rechten Seitenleiste, solange sie offen ist', () => {
    setActivePinia(createPinia())
    const [bar] = slotsOf(rendererPlugins).rightBars
    expect(bar).toBe(gitRenderer.rightBars?.[0])
    expect(bar?.open()).toBe(false)
    // Die Schublade zeigt die Git-Leiste: Sie gilt als offen, wie der Store der Leiste sagt.
    useDrawerStore().showGit()
    expect(useGitBarStore().open).toBe(true)
    expect(bar?.open()).toBe(true)
  })

  it('meldet die Felder aus Git an, statt dass der Rahmen sie importiert (architecture/134)', () => {
    const { panes } = slotsOf(rendererPlugins)
    expect(Object.keys(panes).sort()).toEqual(['gitDiff', 'gitRemote', 'ticketChanges', 'worktreeReview'])
    expect(panes).toEqual(gitRenderer.panes)
  })

  it('ohne die Erweiterung gibt es weder Eintrag noch Leiste noch Felder', () => {
    const slots = slotsOf(rendererPlugins.filter((part) => part !== gitRenderer))
    expect(slots.panes).toEqual({})
    expect(slots.rightBars).toEqual([])
    expect(slots.statusItems).not.toContain(gitRenderer.statusItems?.[0])
  })
})
