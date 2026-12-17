/**
 * Wann das Terminal einer Session die Tastatur nimmt (technik/248; aus
 * `use-session-focus.ts` gezogen, technik/249). Reine Funktionen; wer fragt und
 * wann, bleibt im Composable.
 */

/** „Umbenennen“ und die Suche behalten die Tastatur: Das Terminal nimmt sie ihnen nicht. */
export function dialogKeepsKeys(kind: string | undefined): boolean {
  return kind === 'rename' || kind === 'rename-shell' || kind === 'app-search'
}

/** Was die Tastatur gerade woanders hält. */
interface FocusState {
  fullscreen: boolean
  /** In der geteilten Ansicht: Diese Hälfte ist die aktive. */
  hasKeys: boolean
  /** Die ersten Schritte im Vollbild halten den Fokus; gefragt wird erst, wenn es darauf ankommt. */
  startStepsHold: () => boolean
  /** Ein Dialog behält die Tastatur (`dialogKeepsKeys`). */
  dialogHolds: boolean
  pickerOpen: boolean
  covered: boolean
}

/**
 * Tastatur nur im Vollbild und in der geteilten Ansicht nur in der aktiven Hälfte, sonst gibt
 * das Terminal sie ab (`blur`). Halten die ersten Schritte, ein Dialog, die Auswahl beim
 * Ziehen oder ein Overlay sie, bleibt alles, wie es ist (`none`).
 */
export function focusStep(state: FocusState): 'blur' | 'focus' | 'none' {
  if (!state.fullscreen || !state.hasKeys) return 'blur'
  if (state.startStepsHold()) return 'none'
  return state.dialogHolds || state.pickerOpen || state.covered ? 'none' : 'focus'
}

/**
 * Die Kopfzeile des Feldes behält die Tastatur; die Suche hält sie als Dialog (`holdsKeys`).
 * Die Aufbauschritte einer Session geben sie nach dem ersten Bild ab (`yieldsFrom`). Aus
 * `use-terminal-intent.ts` hierher gezogen (technik/249); `active` ist das fokussierte Element.
 */
export function holdsFocus(
  pane: Element | null | undefined,
  yieldsFrom?: string,
  active: Element | null = document.activeElement
): boolean {
  if (!active) return false
  return pane?.contains(active) === true && (yieldsFrom === undefined || !active.closest(yieldsFrom))
}
