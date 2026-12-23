import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { single, type Content } from '@src/renderer/src/frame/layout'
import { useViewStore } from '@src/renderer/src/stores/view'
import { sid } from '@tests/fakes/session-id'

/** Ein Zuhause je Session und Datei über alle Tabs (app-rahmen/94): die Abfragen des View-Stores. */

const file = (path: string): Content => ({ kind: 'file', path })
const terminal = (id: string): Content => ({ kind: 'session', id: sid(id), reading: false })

let view: ReturnType<typeof useViewStore>
beforeEach(() => {
  setActivePinia(createPinia())
  view = useViewStore()
})

/** Ein Workspace-Tab mit Datei und Terminal, davor das Archiv im losen Tab. */
async function workspaceBehindPage(): Promise<number> {
  await view.showWorkspace()
  await view.open(file('a.md'))
  await view.open(terminal('s'))
  const workspace = view.frontTab!.id
  await view.navigate({ type: 'page', kind: 'archive' })
  return workspace
}

describe('Abfragen über alle Tabs', () => {
  it('finden Session, Terminal und Datei auch im Workspace-Tab hinter einer Seite', async () => {
    await workspaceBehindPage()
    expect(view.paneOfFile('a.md')).toBeDefined()
    expect(view.paneOfSession(sid('s'))).toBeDefined()
    expect(view.paneOfTerminal(sid('s'))).toBe(view.paneOfSession(sid('s')))
    expect(view.sessionsInPanes.has(sid('s'))).toBe(true)
    expect(view.filesInPanes.has('a.md')).toBe(true)
    expect(view.homeOf(file('a.md'))).toBe(view.paneOfFile('a.md'))
    expect(view.paneOfFile('fehlt.md')).toBeUndefined()
  })

  it('gezeigt ist nur, was im vorderen Tab steht: `inFront`, `shownPaneOfTerminal`, `terminalIds` und die Tastatur', async () => {
    await workspaceBehindPage()
    const pane = view.paneOfTerminal(sid('s'))!
    expect(view.inFront(pane)).toBe(false)
    expect(view.shownPaneOfTerminal(sid('s'))).toBeUndefined()
    expect(view.terminalIds).toEqual([])
    expect(view.hasKeys(sid('s'))).toBe(false)
    await view.showWorkspace()
    expect(view.inFront(pane)).toBe(true)
    expect(view.shownPaneOfTerminal(sid('s'))).toBe(pane)
    expect(view.terminalIds).toEqual([sid('s')])
    expect(view.hasKeys(sid('s'))).toBe(true)
  })
})

describe('Öffnen, was schon ein Zuhause hat', () => {
  it('Cmd+P auf eine Datei im Tab dahinter bringt ihn nach vorn und aktiviert ihr Feld', async () => {
    const workspace = await workspaceBehindPage()
    await view.showFile('a.md')
    expect(view.frontTab?.id).toBe(workspace)
    expect(view.activePane).toBe(view.paneOfFile('a.md'))
    expect(view.tabList).toHaveLength(2)
  })

  it('ein freies Feld nimmt nichts, was in einem anderen Tab steht', async () => {
    await workspaceBehindPage()
    await view.newWorkspaceTab()
    const empty = view.activePane!
    expect(await view.fillPane(empty, file('a.md'))).toBe(false)
    expect(view.contentOf(empty)).toBeUndefined()
    expect(await view.fillPane(empty, file('neu.md'))).toBe(true)
    expect(view.contentOf(empty)).toEqual(file('neu.md'))
  })

  it('ein gespeicherter Workspace mit einer Datei aus einem anderen Tab nimmt sie mit; ihr Feld dort bleibt leer', async () => {
    const workspace = await workspaceBehindPage()
    const before = view.paneOfFile('a.md')!
    await view.openWorkspaceTab('w1', single('p1', file('a.md')))
    expect(view.frontTab?.workspaceId).toBe('w1')
    expect(view.panes.map(({ content }) => content)).toEqual([file('a.md')])
    expect(view.paneOfFile('a.md')).not.toBe(before)
    expect(view.tabPanes.find(({ id }) => id === before)?.content).toBeUndefined()
    expect(view.tabPanes.some(({ id }) => id === before)).toBe(true)
    expect(view.paneOfTerminal(sid('s'))).toBeDefined()
    expect(view.tabList.find(({ id }) => id === workspace)?.panes).toBe(2)
  })
})

describe('wohin Neues kommt (Entscheidung 22)', () => {
  it('Cmd+P mit einer Seite vorn: in den losen Tab, nicht in den Workspace dahinter', async () => {
    await workspaceBehindPage()
    await view.showFile('neu.md')
    expect(view.frontTab?.kind).toBe('loose')
    expect(view.panes.map(({ content }) => content)).toEqual([file('neu.md')])
    expect(view.arrangementPanes).toHaveLength(2)
  })

  it('„Daneben öffnen“ mit einer Seite vorn: ebenso in den losen Tab', async () => {
    await workspaceBehindPage()
    view.showFileBeside('neu.md')
    await Promise.resolve()
    expect(view.frontTab?.kind).toBe('loose')
    expect(view.activeFile).toBe('neu.md')
    expect(view.arrangementPanes).toHaveLength(2)
  })

  it('ein neues Terminal mit Workspace-Tab vorn bekommt dort ein neues Feld', async () => {
    await workspaceBehindPage()
    await view.showWorkspace()
    await view.open({ kind: 'shell', shell: '1' })
    expect(view.frontTab?.kind).toBe('workspace')
    expect(view.panes).toHaveLength(3)
  })

  it('ein neues Terminal mit einer Seite vorn: im losen Tab', async () => {
    await workspaceBehindPage()
    await view.open({ kind: 'shell', shell: '1' })
    expect(view.frontTab?.kind).toBe('loose')
    expect(view.panes.map(({ content }) => content)).toEqual([{ kind: 'shell', shell: '1' }])
  })
})

describe('fester Tab mit Seite (Entscheidung 23)', () => {
  it('ein Link öffnet sein Ziel im losen Tab; die feste Seite bleibt', async () => {
    await view.openInNewTab({ view: { kind: 'archive' } })
    const kept = view.frontTab!.id
    await view.showFile('t.md')
    expect(view.frontTab?.kind).toBe('loose')
    expect(view.tabList.find(({ id }) => id === kept)?.view).toEqual({ kind: 'archive' })
  })
})
