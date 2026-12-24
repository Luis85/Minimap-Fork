import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Content } from '@src/renderer/src/frame/layout'
import { frontTab } from '@src/renderer/src/frame/tabs'
import { useViewStore } from '@src/renderer/src/stores/view'
import { openView } from '../../../builders'

const file = (path: string): Content => ({ kind: 'file', path })

let view: ReturnType<typeof useViewStore>
beforeEach(() => {
  setActivePinia(createPinia())
  view = useViewStore()
})

describe('View-Store über den vorderen Tab (app-rahmen/91)', () => {
  it('beginnt mit einem losen Tab, der die Session-Übersicht zeigt', () => {
    expect(view.tabs.list).toEqual([{ id: 0, kind: 'loose', view: { kind: 'grid' } }])
    expect(view.view).toEqual({ kind: 'grid' })
  })

  it('zeigt die View des vorderen Tabs und schreibt jeden Wechsel in ihn', async () => {
    await view.navigate({ type: 'show', content: file('a.md') })
    expect(view.view).toEqual(openView(file('a.md')))
    expect(frontTab(view.tabs)?.view).toBe(view.view)
    await view.navigate({ type: 'split', edge: 'right', content: file('b.md') })
    expect(frontTab(view.tabs)?.view).toBe(view.view)
    await view.navigate({ type: 'leave' })
    expect(view.view).toEqual({ kind: 'grid' })
    expect(frontTab(view.tabs)?.view).toBe(view.view)
  })

  it('was allein gezeigt wird, ersetzt den Inhalt des losen Tabs, ohne einen zweiten anzulegen', async () => {
    await view.navigate({ type: 'show', content: file('a.md') })
    await view.navigate({ type: 'show', content: file('b.md') })
    await view.navigate({ type: 'grid' })
    expect(view.tabs.list).toHaveLength(1)
    expect(view.tabs.list[0]).toMatchObject({ id: 0, kind: 'loose' })
    expect(view.tabs.front).toBe(0)
  })

  it('hält den Stand der Tabs gleich, wenn sich die Ansicht nicht ändert', async () => {
    await view.navigate({ type: 'show', content: file('a.md') })
    const before = view.tabs
    view.hover({ pane: 'p1', edge: 'bottom' })
    expect(view.tabs).toBe(before)
  })
})

describe('Wege der Tabs für die Leiste (app-rahmen/92)', () => {
  const kinds = () => view.tabList.map(({ kind }) => kind)

  it('tabList nennt Art, Ansicht, Zahl der Felder, den vorderen Tab und die Zahl des unbenannten Workspace-Tabs', async () => {
    await view.showWorkspace()
    await view.open(file('a.md'))
    await view.open(file('b.md'))
    await view.navigate({ type: 'page', kind: 'archive' })
    // Der Workspace-Tab entstand rechts neben dem losen Tab; die Seite kommt wieder in den losen.
    expect(view.tabList).toEqual([
      { id: 0, kind: 'loose', view: { kind: 'archive' }, panes: 0, front: true },
      { id: 1, kind: 'workspace', view: view.tabs.list[1]!.view, panes: 2, front: false, number: 1 }
    ])
    expect(view.frontTab?.id).toBe(0)
    expect(view.retainedTab?.id).toBe(1)
  })

  it('Andere Tabs schließen lässt nur den Tab, der dann vorn steht (app-rahmen/93)', async () => {
    await view.showWorkspace()
    await view.newWorkspaceTab()
    await view.navigate({ type: 'page', kind: 'archive' })
    expect(view.tabList).toHaveLength(3)
    const kept = view.tabList[1]!.id
    expect(await view.closeOtherTabs(kept)).toBe(true)
    expect(view.tabList.map(({ id, front }) => [id, front])).toEqual([[kept, true]])
  })

  it('„In neuem Tab öffnen“ legt einen festen Tab an; steht das Ziel schon in einem Tab, kommt dieser nach vorn', async () => {
    await view.openInNewTab({ content: file('a.md') })
    expect(kinds()).toEqual(['loose', 'kept'])
    expect(view.frontTab?.kind).toBe('kept')
    expect(view.activeFile).toBe('a.md')
    await view.showTab(view.tabList[0]!.id)
    await view.openInNewTab({ content: file('a.md') })
    expect(kinds()).toEqual(['loose', 'kept'])
    expect(view.frontTab?.kind).toBe('kept')
    await view.openInNewTab({ view: { kind: 'archive' } })
    expect(kinds()).toEqual(['loose', 'kept', 'kept'])
    expect(view.view).toEqual({ kind: 'archive' })
  })

  it('„Tab behalten“ macht den losen Tab fest; das Nächste öffnet wieder in einem losen', async () => {
    await view.navigate({ type: 'show', content: file('a.md') })
    await view.keepTab(view.frontTab!.id)
    expect(kinds()).toEqual(['kept'])
    await view.navigate({ type: 'show', content: file('b.md') })
    expect(kinds()).toEqual(['kept', 'loose'])
    expect(view.activeFile).toBe('b.md')
  })

  it('ein Klick auf den Tab bringt ihn nach vorn; Schließen holt den vorigen nach vorn', async () => {
    await view.showWorkspace()
    await view.open(file('a.md'))
    const workspace = view.frontTab!.id
    await view.navigate({ type: 'show', content: file('b.md') })
    expect(view.frontTab?.kind).toBe('loose')
    await view.showTab(workspace)
    expect(view.activeFile).toBe('a.md')
    await view.showTab(view.tabList.find(({ kind }) => kind === 'loose')!.id)
    expect(view.activeFile).toBe('b.md')
    expect(await view.closeTab(view.frontTab!.id)).toBe(true)
    expect(kinds()).toEqual(['workspace'])
    expect(view.activeFile).toBe('a.md')
  })

  it('der letzte Tab schließt nicht ins Leere: Die Leiste zeigt danach das Raster im losen Tab', async () => {
    await view.navigate({ type: 'show', content: file('a.md') })
    await view.closeTab(view.frontTab!.id)
    expect(view.tabList).toHaveLength(1)
    expect(view.view).toEqual({ kind: 'grid' })
  })

  it('kennt keine Grenze der Zahl: fünfzig Tabs bleiben offen, keiner schließt sich selbst (app-rahmen/99)', async () => {
    for (let n = 0; n < 50; n++) await view.newWorkspaceTab()
    expect(view.tabList).toHaveLength(51)
    expect(view.frontTab?.id).toBe(view.tabList.at(-1)!.id)
  })

  it('Verschieben ändert weder die Ansicht noch den vorderen Tab (app-rahmen/99)', async () => {
    await view.openInNewTab({ view: { kind: 'archive' } })
    await view.newWorkspaceTab()
    const front = view.frontTab!.id
    const shown = view.view
    view.moveTab(front, 0)
    expect(view.tabList[0]!.id).toBe(front)
    expect(view.frontTab!.id).toBe(front)
    expect(view.view).toBe(shown)
  })
})
