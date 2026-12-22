/**
 * Die Tabs eines Fensters (app-rahmen/91, 92, Plan `.scratch/app-rahmen/specs/tabs.md`, Abschnitt „Modell“).
 * Reine Logik ohne Vue: eine geordnete Liste, der vordere Tab, der zuletzt benutzte Workspace-Tab und je Tab seine
 * `View`. Wohin ein Schritt geht, entscheidet `main-view.ts`; der Store `stores/view.ts` hält den Stand.
 * Höchstens ein Tab ist lose (Entscheidung 5); die Leiste ist nie leer (Entscheidung 16). Ein Workspace-Tab zeigt
 * immer eine Anordnung (`open`).
 */
import { panes, type Content } from './layout'
import { contentsOf, viewKey, type View } from './view-history'

export type TabKind = 'workspace' | 'loose' | 'kept'

export interface Tab {
  /** Fest für die Lebenszeit des Tabs. */
  id: number
  kind: TabKind
  view: View
  /** Nur ein Workspace-Tab: die ID seines gespeicherten Workspace, ohne sie ist er ungespeichert. */
  workspaceId?: string
}

export interface Tabs {
  list: readonly Tab[]
  /** Die ID des vorderen Tabs. */
  front: number
  /** Die nächste freie ID; ein Zähler hält das Modul deterministisch. */
  next: number
  /**
   * Der zuletzt vorn gezeigte Workspace-Tab (Entscheidung 20): Hinter einer Seite oder dem losen Tab bleibt er
   * montiert, und der Bereich Workspace bringt ihn nach vorn. Ohne ihn gibt es keinen Workspace-Tab.
   */
  workspace?: number
}

const overview: View = { kind: 'grid' }

/** Ein Fenster beginnt mit einem losen Tab, der die Session-Übersicht zeigt. */
export const initialTabs = (): Tabs => ({ list: [{ id: 0, kind: 'loose', view: overview }], front: 0, next: 1 })

/** Der vordere Tab; zeigt `front` auf keinen, der erste. */
export const frontTab = (tabs: Tabs): Tab | undefined => tabs.list.find(({ id }) => id === tabs.front) ?? tabs.list[0]

export const frontView = (tabs: Tabs): View => frontTab(tabs)?.view ?? overview

export const tabById = (tabs: Tabs, id: number | undefined): Tab | undefined =>
  id === undefined ? undefined : tabs.list.find((tab) => tab.id === id)

export const looseTab = (tabs: Tabs): Tab | undefined => tabs.list.find(({ kind }) => kind === 'loose')

/** Der zuletzt benutzte Workspace-Tab, solange ein anderer Tab vorn steht: Er bleibt dahinter montiert. */
export function retainedTab(tabs: Tabs): Tab | undefined {
  const workspace = tabById(tabs, tabs.workspace)
  return workspace && workspace.id !== frontTab(tabs)?.id ? workspace : undefined
}

const withTab = (tabs: Tabs, id: number, change: (tab: Tab) => Tab): Tabs => ({
  ...tabs,
  list: tabs.list.map((tab) => (tab.id === id ? change(tab) : tab))
})

function insertRightOfFront(tabs: Tabs, tab: Tab): Tabs {
  const front = frontTab(tabs)
  const at = front ? tabs.list.indexOf(front) + 1 : 0
  return { ...tabs, list: [...tabs.list.slice(0, at), tab, ...tabs.list.slice(at)], front: tab.id, next: tabs.next + 1 }
}

/** Der Tab `id` zeigt `view`; ändert sie sich nicht, bleibt der Stand derselbe. */
export function withTabView(tabs: Tabs, id: number, view: View): Tabs {
  const tab = tabById(tabs, id)
  if (!tab || tab.view === view) return tabs
  return withTab(tabs, id, (one) => ({ ...one, view }))
}

/** Ein Tab wird zum Workspace-Tab, etwa wenn man im losen Tab teilt (Entscheidung 5). */
export function asWorkspace(tabs: Tabs, id: number): Tabs {
  if (!tabs.list.some((tab) => tab.id === id && tab.kind !== 'workspace')) return tabs
  return withTab(tabs, id, (tab) => ({ ...tab, kind: 'workspace' }))
}

/** Legt einen Tab rechts neben dem vorderen an, ohne ihn nach vorn zu bringen, etwa die gemerkte Anordnung beim Start. */
export function addBehind(tabs: Tabs, kind: Exclude<TabKind, 'loose'>, view: View): Tabs {
  const front = frontTab(tabs)
  const at = front ? tabs.list.indexOf(front) + 1 : 0
  const tab: Tab = { id: tabs.next, kind, view }
  return { ...tabs, list: [...tabs.list.slice(0, at), tab, ...tabs.list.slice(at)], next: tabs.next + 1 }
}

/** Zeigt `view` im losen Tab und bringt ihn nach vorn; gibt es keinen, entsteht er rechts neben dem vorderen. */
export function openLoose(tabs: Tabs, view: View): Tabs {
  const loose = tabs.list.find(({ kind }) => kind === 'loose')
  if (!loose) return insertRightOfFront(tabs, { id: tabs.next, kind: 'loose', view })
  return { ...withTab(tabs, loose.id, (tab) => ({ ...tab, view })), front: loose.id }
}

/** Öffnet einen Tab rechts neben dem vorderen und bringt ihn nach vorn; ein loser ersetzt den bestehenden. */
export function openTab(tabs: Tabs, kind: TabKind, view: View, workspaceId?: string): Tabs {
  if (kind === 'loose') return openLoose(tabs, view)
  const id = tabs.next
  return insertRightOfFront(
    tabs,
    kind === 'workspace' && workspaceId !== undefined ? { id, kind, view, workspaceId } : { id, kind, view }
  )
}

/** Die `View` des vorderen Tabs; ändert sie sich nicht, bleibt der Stand derselbe. Ohne Tab entsteht ein loser. */
export function withFrontView(tabs: Tabs, view: View): Tabs {
  const front = frontTab(tabs)
  if (!front) return openLoose(tabs, view)
  if (front.view === view) return tabs
  return withTab(tabs, front.id, (tab) => ({ ...tab, view }))
}

export function bringToFront(tabs: Tabs, id: number): Tabs {
  if (tabs.front === id || !tabs.list.some((tab) => tab.id === id)) return tabs
  return { ...tabs, front: id }
}

/** Der lose Tab wird fest („Tab behalten“); andere Tabs bleiben, wie sie sind. */
export function keepTab(tabs: Tabs, id: number): Tabs {
  if (!tabs.list.some((tab) => tab.id === id && tab.kind === 'loose')) return tabs
  return withTab(tabs, id, (tab) => ({ ...tab, kind: 'kept' }))
}

/**
 * Schließt einen Tab; der Platz vorn geht an den rechten, sonst den linken Nachbarn. War es der letzte, zeigt
 * ein loser Tab die Session-Übersicht (Entscheidung 16).
 */
export function closeTab(tabs: Tabs, id: number): Tabs {
  const at = tabs.list.findIndex((tab) => tab.id === id)
  if (at < 0) return tabs
  const list = tabs.list.filter((tab) => tab.id !== id)
  const heir = list[at] ?? list[at - 1]
  if (!heir) return { list: [{ id: tabs.next, kind: 'loose', view: overview }], front: tabs.next, next: tabs.next + 1 }
  const { workspace, ...rest } = tabs
  const closed = { ...rest, list, front: frontTab(tabs)?.id === id ? heir.id : tabs.front }
  return workspace === undefined || workspace === id ? closed : { ...closed, workspace }
}

/** Ein loser oder fester Tab mit mehr als einem Feld ist geteilt worden. */
const isSplit = (view: View): boolean => view.kind === 'open' && panes(view.layout).length > 1

/** Ein Workspace-Tab ist kein Overlay mehr: Schließen leert sein Feld wie in jeder Anordnung. */
function asArrangement(tab: Tab): Tab {
  if (tab.view.kind !== 'open' || !tab.view.overlay) return tab
  const { overlay: _overlay, ...view } = tab.view
  return { ...tab, view }
}

/**
 * Hält die Regeln des Modells nach jedem Schritt (app-rahmen/92): Ein geteilter loser oder fester Tab wird zum
 * Workspace-Tab (Entscheidung 5), ein Workspace-Tab trägt kein Overlay, und ein Workspace-Tab vorn ist der zuletzt
 * benutzte (Entscheidung 20). Ändert sich nichts, bleibt der Stand derselbe.
 */
export function settleTabs(tabs: Tabs): Tabs {
  let changed = false
  const list = tabs.list.map((tab) => {
    const kind = tab.kind === 'workspace' || isSplit(tab.view) ? 'workspace' : tab.kind
    const next = kind === 'workspace' ? asArrangement(kind === tab.kind ? tab : { ...tab, kind }) : tab
    if (next !== tab) changed = true
    return next
  })
  const settled = changed ? { ...tabs, list } : tabs
  const front = frontTab(settled)
  const workspace = front?.kind === 'workspace' ? front.id : tabById(settled, tabs.workspace)?.id
  if (workspace === settled.workspace) return settled
  const { workspace: _gone, ...rest } = settled
  return workspace === undefined ? rest : { ...rest, workspace }
}

/** Verschiebt einen Tab an die Stelle `to` (0-basiert, auf die Leiste begrenzt). */
export function moveTab(tabs: Tabs, id: number, to: number): Tabs {
  const tab = tabs.list.find((item) => item.id === id)
  if (!tab) return tabs
  const rest = tabs.list.filter((item) => item !== tab)
  const at = Math.max(0, Math.min(rest.length, to))
  return { ...tabs, list: [...rest.slice(0, at), tab, ...rest.slice(at)] }
}

/** Eine Session ist dieselbe, ob als Terminal oder Leseansicht; alles andere gleicht sich im Ganzen. */
const contentKey = (content: Content): string =>
  content.kind === 'session' ? `session:${content.id}` : JSON.stringify(content)

const isLayout = (view: View): boolean => view.kind === 'open'

/**
 * Der Tab, der schon hält, was gesucht ist: eine Session, Shell oder Datei in einem seiner Felder, oder eine
 * Seite mit dem Schlüssel `viewKey` (Anordnungen findet man über ihre Inhalte). `except` bleibt außen vor.
 */
export function tabWith(tabs: Tabs, target: Content | string, except?: number): Tab | undefined {
  const others = tabs.list.filter(({ id }) => id !== except)
  if (typeof target === 'string') return others.find(({ view }) => !isLayout(view) && viewKey(view) === target)
  const wanted = contentKey(target)
  return others.find(({ view }) => contentsOf(view).some((content) => contentKey(content) === wanted))
}
