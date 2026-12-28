/**
 * Welche Inhalte ein Fenster hält und welche davon ein Wechsel verlässt (oberflaechen-architektur/23): in jedem Tab,
 * gezeichnet oder nicht, auch Seiten und was ein Overlay verdeckt. Reine Logik ohne Vue. Die Wächter der Bereiche, die
 * noch nicht umgezogen sind, rechnen weiter je Feld (`leavingOf`, `heldLayoutsOf`).
 */
import type { PaneId } from '../../../shared/pane'
import { panes, sameThing, type Content, type Pane } from './layout'
import type { Frame } from './main-view'
import type { View } from './view-history'
import { dataKey } from './view-showing'

/** Ein Inhalt mit gemerktem Namen und Angaben, wie das Register sie nimmt (`typeOf`). */
export interface HeldContent {
  readonly tab: number
  /** Sein Feld; ohne ist er eine Seite. */
  readonly pane?: PaneId
  /** Unter einem Overlay, oder das Board, zu dem „◀“ führt: Er kommt zurück, gezeichnet ist er nicht. */
  readonly covered?: true
  /** Das Feld ist leer. Seine gemerkte Belegung zählt nur für die Rückfrage. */
  readonly unresolved?: true
  readonly name: string
  readonly params: object
  /** Was sein Feld zeigt, für den Vergleich. */
  readonly content?: Content
}

type Place = Pick<HeldContent, 'tab' | 'covered'>

const pageIn = (at: Place, { kind: name, ...params }: { readonly kind: string }): HeldContent => ({
  ...at,
  name,
  params
})

/** Auch was gerade fehlt (`unresolved`): Der Platz ist noch gemerkt, und der Bereich kann dazu etwas halten. */
function paneIn(at: Place, { id, content = undefined, unresolved }: Pane): HeldContent[] {
  const shown = content ?? unresolved
  if (!shown) return []
  const { kind: name, ...params } = shown
  return [{ ...at, pane: id, name, params, content: shown, ...(!content && { unresolved: true as const }) }]
}

/** Die Inhalte einer Ansicht des Tabs, samt dem, wohin sie zurückführt. */
export function heldIn(view: View, at: Place): HeldContent[] {
  const covered: Place = { tab: at.tab, covered: true }
  if (view.kind === 'starting') return view.via ? [pageIn(covered, view.via)] : []
  if (view.kind !== 'open') return [pageIn(at, view)]
  return [
    ...panes(view.layout).flatMap((pane) => paneIn(at, pane)),
    ...(view.via ? [pageIn(covered, view.via)] : []),
    ...(view.overlay?.under ? heldIn(view.overlay.under, covered) : [])
  ]
}

/** Alles, was das Fenster hält, Tab für Tab. */
export const heldOf = (frame: Frame): HeldContent[] =>
  frame.tabs.list.flatMap(({ id, view }) => heldIn(view, { tab: id }))

/**
 * Ob beide Angaben dieselben sind. Keine Daten sind es nur, wenn jeder Wert derselbe ist: Im Zweifel ist es ein anderer
 * Inhalt, und der Wechsel fragt.
 */
function sameParams(a: object, b: object): boolean {
  try {
    return dataKey(a) === dataKey(b)
  } catch {
    const others = new Map<string, unknown>(Object.entries(b))
    const own = Object.entries(a)
    return own.length === others.size && own.every(([name, value]) => others.has(name) && others.get(name) === value)
  }
}

/** Ob beide derselbe Inhalt sind: in Feldern wie überall (`sameThing`), bei Seiten Name und alle Angaben. */
export function sameHeld(a: HeldContent, b: HeldContent): boolean {
  if (a.content && b.content) return sameThing(a.content, b.content)
  return !a.content && !b.content && a.name === b.name && sameParams(a.params, b.params)
}

/** Was nach dem Plan nirgends mehr steht, jeder Inhalt einmal. Ein Wechsel des Tabs verlässt nichts. */
export function leavingHeld(before: Frame, planned: Frame): HeldContent[] {
  const after = heldOf(planned)
  return heldOf(before).filter(
    (one, at, all) =>
      !after.some((kept) => sameHeld(kept, one)) && all.findIndex((other) => sameHeld(other, one)) === at
  )
}
