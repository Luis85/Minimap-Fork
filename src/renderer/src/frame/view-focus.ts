/**
 * Wann der Rahmen einer Ansicht den Fokus gibt (oberflaechen-architektur/22, A8). Rein: `ViewShell.vue` sagt, wo er
 * steht, und setzt ihn.
 */

/** Wo der Fokus gerade steht. */
interface FocusPlace {
  /** Das Element mit dem Fokus. */
  readonly active: Element | null
  /** Die Hülle mit dem Inhalt der Ansicht. */
  readonly content: Pick<Element, 'contains'>
  /** Ein Dialog, Menü oder Popup liegt darüber (Stapel der Overlays). */
  readonly covered: boolean
}

/** Niemand hat den Fokus, etwa weil sein Element verschwand: Der Browser gibt ihn dann dem `body`. */
export const focusLost = (active: Element | null): boolean => !active || active === active.ownerDocument.body

/**
 * Ob die Ansicht den Fokus noch braucht: Nichts liegt darüber, und er steht nicht schon in ihr. Auf der Hülle selbst
 * steht er nicht in ihr: Dort landet er, wenn eine Ansicht keine Stelle nennt, und bei einem Klick auf ihren Text.
 */
export const wantsFocus = ({ active, content, covered }: FocusPlace): boolean =>
  !covered && (active === content || !content.contains(active))

/**
 * Ob sie ihn nach dem Zeigen bekommt. `from` hatte ihn, als sie gezeigt wurde: Ging der Nutzer inzwischen, etwa während
 * ihr Code lud, woandershin, bleibt er dort; auf der Hülle ist er schon bei ihr.
 */
export const takesFocusFrom = (place: FocusPlace, from: Element | null): boolean =>
  wantsFocus(place) && (place.active === from || place.active === place.content || focusLost(place.active))

/**
 * Ob mit diesem Wechsel des obersten Overlays ein Dialog zu Ende ging und nichts mehr offen ist. Ein Menü zählt nicht:
 * Es gibt den Fokus an seinen Knopf zurück, und dort bleibt er.
 */
export const dialogEnded = (
  top: { readonly kind: string } | undefined,
  before: { readonly kind: string } | undefined
): boolean => !top && before !== undefined && before.kind !== 'menu'
