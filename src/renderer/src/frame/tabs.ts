/**
 * Die Tabs eines Fensters (app-rahmen/91, Plan `.scratch/app-rahmen/specs/tabs.md`, Abschnitt „Modell“).
 * Reine Logik ohne Vue: eine geordnete Liste, der vordere Tab und je Tab seine `View`. Die heutige `Frame`
 * (`main-view.ts`) ist der Inhalt des vorderen Tabs; der Store `stores/view.ts` liest und schreibt ihn.
 * Höchstens ein Tab ist lose (Entscheidung 5); die Leiste ist nie leer (Entscheidung 16).
 */
import type { Content } from './layout'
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
}

const overview: View = { kind: 'grid' }

/** Ein Fenster beginnt mit einem losen Tab, der die Session-Übersicht zeigt. */
export const initialTabs = (): Tabs => ({ list: [{ id: 0, kind: 'loose', view: overview }], front: 0, next: 1 })

/** Der vordere Tab; zeigt `front` auf keinen, der erste. */
export const frontTab = (tabs: Tabs): Tab | undefined => tabs.list.find(({ id }) => id === tabs.front) ?? tabs.list[0]

export const frontView = (tabs: Tabs): View => frontTab(tabs)?.view ?? overview

const withTab = (tabs: Tabs, id: number, change: (tab: Tab) => Tab): Tabs => ({
  ...tabs,
  list: tabs.list.map((tab) => (tab.id === id ? change(tab) : tab))
})

function insertRightOfFront(tabs: Tabs, tab: Tab): Tabs {
  const front = frontTab(tabs)
  const at = front ? tabs.list.indexOf(front) + 1 : 0
  return { list: [...tabs.list.slice(0, at), tab, ...tabs.list.slice(at)], front: tab.id, next: tabs.next + 1 }
}

/** Zeigt `view` im losen Tab und bringt ihn nach vorn; gibt es keinen, entsteht er rechts neben dem vorderen. */
export function openLoose(tabs: Tabs, view: View): Tabs {
  const loose = tabs.list.find(({ kind }) => kind === 'loose')
  if (!loose) return insertRightOfFront(tabs, { id: tabs.next, kind: 'loose', view })
  return { ...withTab(tabs, loose.id, (tab) => ({ ...tab, view })), front: loose.id }
}

/** Öffnet einen Tab rechts neben dem vorderen und bringt ihn nach vorn; ein loser ersetzt den bestehenden. */
export function open(tabs: Tabs, kind: TabKind, view: View, workspaceId?: string): Tabs {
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
export function keep(tabs: Tabs, id: number): Tabs {
  if (!tabs.list.some((tab) => tab.id === id && tab.kind === 'loose')) return tabs
  return withTab(tabs, id, (tab) => ({ ...tab, kind: 'kept' }))
}

/**
 * Schließt einen Tab; der Platz vorn geht an den rechten, sonst den linken Nachbarn. War es der letzte, zeigt
 * ein loser Tab die Session-Übersicht (Entscheidung 16).
 */
export function close(tabs: Tabs, id: number): Tabs {
  const at = tabs.list.findIndex((tab) => tab.id === id)
  if (at < 0) return tabs
  const list = tabs.list.filter((tab) => tab.id !== id)
  const heir = list[at] ?? list[at - 1]
  if (!heir) return { list: [{ id: tabs.next, kind: 'loose', view: overview }], front: tabs.next, next: tabs.next + 1 }
  return { ...tabs, list, front: frontTab(tabs)?.id === id ? heir.id : tabs.front }
}

/** Verschiebt einen Tab an die Stelle `to` (0-basiert, auf die Leiste begrenzt). */
export function moveTo(tabs: Tabs, id: number, to: number): Tabs {
  const tab = tabs.list.find((item) => item.id === id)
  if (!tab) return tabs
  const rest = tabs.list.filter((item) => item !== tab)
  const at = Math.max(0, Math.min(rest.length, to))
  return { ...tabs, list: [...rest.slice(0, at), tab, ...rest.slice(at)] }
}

/** Eine Session ist dieselbe, ob als Terminal oder Leseansicht; alles andere gleicht sich im Ganzen. */
const contentKey = (content: Content): string =>
  content.kind === 'session' ? `session:${content.id}` : JSON.stringify(content)

const isLayout = (view: View): boolean => view.kind === 'open' || view.kind === 'detail'

/**
 * Der Tab, der schon hält, was gesucht ist: eine Session, Shell oder Datei in einem seiner Felder, oder eine
 * Seite mit dem Schlüssel `viewKey` (Anordnungen findet man über ihre Inhalte). `except` bleibt außen vor.
 */
export function tabOf(tabs: Tabs, target: Content | string, except?: number): Tab | undefined {
  const others = tabs.list.filter(({ id }) => id !== except)
  if (typeof target === 'string') return others.find(({ view }) => !isLayout(view) && viewKey(view) === target)
  const wanted = contentKey(target)
  return others.find(({ view }) => contentsOf(view).some((content) => contentKey(content) === wanted))
}
