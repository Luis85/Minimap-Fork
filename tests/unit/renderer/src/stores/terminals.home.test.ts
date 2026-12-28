import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import type { Content } from '@src/renderer/src/frame/layout'
import { session } from '@tests/unit/builders'
import { useShowAlone } from '@src/renderer/src/composables/use-show-alone'
import { useRightSidebarStore } from '@src/renderer/src/stores/right-sidebar'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useShellsStore } from '@src/renderer/src/stores/shells'
import { useDragStore } from '@src/renderer/src/stores/drag'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { sid } from '@tests/fakes/session-id'

/** Ein Zuhause über alle Tabs (app-rahmen/94): Ziehen in eine Randzone und das andere Fenster. */

const file = (path: string): Content => ({ kind: 'file', path })
const terminal: Content = { kind: 'session', id: sid('s'), reading: false }

let api: FakeApi
let drag: ReturnType<typeof useDragStore>
let terminals: ReturnType<typeof useTerminalsStore>
let view: ReturnType<typeof useViewStore>
let viewTabs: ReturnType<typeof useViewTabsStore>
let viewOpen: ReturnType<typeof useViewOpenStore>
beforeEach(() => {
  api = fakeApi()
  vi.clearAllMocks()
  api.terminal.showElsewhere.mockResolvedValue({ permit: 1 })
  api.terminal.focusElsewhere.mockResolvedValue(true)
  setActivePinia(createPinia())
  drag = useDragStore()
  terminals = useTerminalsStore()
  view = useViewStore()
  viewTabs = useViewTabsStore()
  viewOpen = useViewOpenStore()
})
afterEach(() => {
  vi.useRealTimers()
})

/** Ein Workspace-Tab mit Datei und Terminal hinter einem zweiten, leeren Workspace-Tab vorn. */
async function homeBehind(): Promise<number> {
  await viewTabs.showWorkspace()
  await viewOpen.open(file('a.md'))
  await viewOpen.open(terminal)
  const behind = viewTabs.frontTab!.id
  await viewTabs.newWorkspaceTab()
  return behind
}

function dragStarted(path?: string): void {
  vi.useFakeTimers()
  if (path === undefined) drag.contentDragStarted({ sessionId: sid('s') })
  else drag.fileDragStarted(path)
  vi.advanceTimersByTime(1)
}

describe('Ziehen in eine Randzone', () => {
  it('ist aus für eine Datei oder Session, die in einem anderen Tab steht; der Tab bleibt, wie er war', async () => {
    const behind = await homeBehind()
    const target = { pane: view.activePane!, edge: 'right' as const }
    const before = viewTabs.tabs.list.find(({ id }) => id === behind)!.view
    dragStarted('a.md')
    expect(drag.zonesShown).toBe(true)
    expect(drag.edgePreview(target)).toBeUndefined()
    drag.dropAtEdge(target, { path: 'a.md' })
    dragStarted()
    expect(drag.edgePreview(target)).toBeUndefined()
    drag.dropAtEdge(target, { sessionId: sid('s') })
    expect(view.panes).toHaveLength(1)
    expect(viewTabs.tabs.list.find(({ id }) => id === behind)!.view).toBe(before)
  })

  it('eine Datei ohne Zuhause teilt wie bisher', async () => {
    await homeBehind()
    const target = { pane: view.activePane!, edge: 'right' as const }
    dragStarted('neu.md')
    expect(drag.edgePreview(target)).toBeDefined()
    drag.dropAtEdge(target, { path: 'neu.md' })
    expect(view.panes.map(({ content }) => content)).toEqual([undefined, file('neu.md')])
  })
})

describe('zwei Fenster (Entscheidung 17)', () => {
  it.each([true, false])(
    'die Seitenleiste übernimmt ein direktes Terminal nur ohne anderes Fenster (frei: %s)',
    async (detached) => {
      const row = session({
        id: 's',
        kind: 'terminal',
        status: 'running',
        location: 'app',
        detached: detached || undefined
      })
      useSessionsStore().sessions = [row]
      api.terminal.showElsewhere.mockResolvedValue(detached ? false : { permit: 1 })
      const sidebar = useRightSidebarStore()
      await sidebar.showSession(row)
      expect(api.terminal.showElsewhere).toHaveBeenCalledExactlyOnceWith(row.id)
      expect(api.terminal.focusElsewhere).toHaveBeenCalledTimes(detached ? 0 : 1)
      expect(sidebar.terminalId).toBe(detached ? row.id : undefined)
      expect(terminals.openIds).toEqual(detached ? [row.id] : [])
    }
  )

  it('eine Session mit Feld in einem Tab dahinter gehört hierher: kein Wechsel ins andere Fenster, ihr Tab kommt nach vorn', async () => {
    const behind = await homeBehind()
    terminals.openIds = []
    expect(terminals.isHere(sid('s'))).toBe(true)
    await terminals.open(sid('s'))
    expect(api.terminal.showElsewhere).not.toHaveBeenCalled()
    expect(viewTabs.frontTab?.id).toBe(behind)
    expect(view.activeTerminal).toBe('s')
  })

  it('eine Session ohne Feld und ohne Terminal hier geht ins andere Fenster', async () => {
    await homeBehind()
    expect(terminals.isHere(sid('anders'))).toBe(false)
    await terminals.open(sid('anders'))
    expect(api.terminal.showElsewhere).toHaveBeenCalledWith(sid('anders'))
    expect(viewTabs.sessionsInPanes.has(sid('anders'))).toBe(false)
  })
})

it.each(['Liste', 'neuer Tab', 'terminal.show', 'Store'])(
  'holt den Codex-Tab nach vorn, ohne ein zweites Terminal anzuhängen (%s)',
  async (source) => {
    const row = session({ id: 's', kind: 'terminal', status: 'running', location: 'app' })
    terminals.follow()
    await viewTabs.showWorkspace()
    const shellId = 'agent-' + row.id
    await useShellsStore().attachAgent({ shellId, agent: 'codex', folder: row.cwd })
    const home = viewTabs.frontTab!.id
    await viewTabs.newWorkspaceTab()
    terminals.syncWithSessions([row])
    expect(terminals.isHere(row.id)).toBe(true)
    if (source === 'Liste') await useShowAlone().openSession(row)
    else if (source === 'neuer Tab') await useShowAlone().openSessionInNewTab(row)
    else if (source === 'Store') await terminals.open(row.id)
    else api.emit('terminal.show', row.id)

    await vi.waitFor(() => expect(viewTabs.frontTab?.id).toBe(home))
    expect(view.contentOf(view.activePane)).toEqual({ kind: 'shell', shell: shellId })
    expect(terminals.openIds).toEqual([])
    expect(api.terminal.showElsewhere).not.toHaveBeenCalled()
  }
)

it('eine beendete Agentenansicht belegt die Session nicht mehr', async () => {
  const shells = useShellsStore()
  shells.shells = [{ id: 'agent-s', agent: 'codex', state: 'ended', connected: true }]
  await terminals.open(sid('s'))
  expect(api.terminal.focusElsewhere).toHaveBeenCalledWith(1)
  expect(terminals.openIds).toEqual([])
})
