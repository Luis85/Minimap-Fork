/**
 * Wann eine Taste ohne Zusatztaste dem Feld gehört, in dem getippt wird: Textfeld,
 * Editor (CodeMirror, `contenteditable`) und Terminal (die Textarea von xterm.js).
 * Rein und klein, auch für den Einstieg (`App.vue`).
 */

/** Tippt der Nutzer gerade in ein Feld? Dann gehören ihm die Tasten. */
export function isTypingTarget(target: { isContentEditable?: boolean; tagName?: string } | null): boolean {
  return !!target && (!!target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName ?? ''))
}

/**
 * `?` öffnet die Übersicht der Tastenkürzel nur, wenn der Fokus nicht in einem
 * Textfeld, Editor oder Terminal liegt (hotkeys-anzeigen/04, Spec „Öffnen“); dort
 * bleibt es ein Zeichen, im Terminal für `claude`.
 */
export function questionMarkOpens(target: EventTarget | null): boolean {
  return !isTypingTarget(target instanceof Element ? target : null)
}
