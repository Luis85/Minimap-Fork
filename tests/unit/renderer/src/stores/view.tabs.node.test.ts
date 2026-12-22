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
