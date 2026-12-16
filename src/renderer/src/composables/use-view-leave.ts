import { handlesEscape, leaveKind } from '../preview/escape'

interface LeaveInputs {
  /** Nur das aktive Feld reagiert auf die Tastatur. */
  active: () => boolean
  /** Der Hauptbereich ist geteilt: Verlassen schließt dieses Feld. */
  split: () => boolean
}

/** Wohin das Verlassen führt; die Ansicht reicht `emit` und Stores herein. */
export interface LeaveServices {
  back: () => void
  close: () => void
  /** Verlässt die Lese-Fokusansicht; `true`, wenn sie offen war (`useDocumentFocusStore().exit`). */
  exitFocus: () => boolean
  /** Stellt ein vergrößertes Feld zurück; `true`, wenn eins vergrößert war (`useViewStore().restore`). */
  restore: () => boolean
}

/**
 * Eine Datei verlassen (technik/248): zurück zur Übersicht oder, in der geteilten Ansicht, dieses
 * Feld schließen. Eine Canvas mit ungeschriebenen Änderungen fragt im Store
 * (`registerLeaveGuard`). Esc schließt nie ein Feld (app-rahmen/41): Es führt zurück zum Raster;
 * ein vergrößertes Feld oder die Fokusansicht stellt es zuerst wieder her (app-rahmen/42). Liegt
 * ein Overlay über der Ansicht, gehört Esc ihm (`useWindowKey`).
 */
export function useViewLeave(inputs: LeaveInputs, services: LeaveServices) {
  function leave(how: 'back' | 'close' = leaveKind(inputs.split())): void {
    if (how === 'close') services.close()
    else services.back()
  }

  function keydown(event: KeyboardEvent): void {
    if (!handlesEscape(event, inputs.active())) return
    // Auch wenn nur die Anordnung zurückgeht: Sonst schlösse dieses Esc eine Rückfrage, die dabei erst aufgeht.
    event.preventDefault()
    if (!services.exitFocus() && !services.restore()) leave('back')
  }

  return { leave, keydown }
}
