/**
 * Wem der Slot eines Feldes gerade gehört (app-rahmen/46). Vorschau und Canvas
 * melden dem Hauptprozess je Feld, was sie zeigen, und ohne Pfad, dass sie
 * gehen; dann endet dort der Wächter des Slots. Rückt ein Feld an einen anderen
 * Platz, entsteht seine Ansicht neu, mit derselben Feld-ID. Ob die alte zuerst
 * geht oder die neue zuerst kommt: Nur wer den Slot zuletzt genommen hat, gibt
 * ihn frei. So beendet die alte Ansicht nie den Wächter der neuen.
 */
import type { PaneId } from '../../../shared/pane'

interface SlotOwners<T> {
  /** `owner` zeigt ab jetzt etwas im Slot des Feldes. */
  claim(pane: PaneId, owner: object, info?: T): void
  /** Die Anmeldung des aktuellen Besitzers, auch wenn ein Vorgänger noch eine Antwort erwartet. */
  current(pane: PaneId): { owner: object; info: T | undefined } | undefined
  /** `owner` geht. `true`: Er hielt den Slot noch, der Hauptprozess soll ihn räumen. */
  release(pane: PaneId, owner: object): boolean
}

export function slotOwners<T = never>(): SlotOwners<T> {
  const owners = new Map<PaneId, { owner: object; info: T | undefined }>()
  return {
    current: (pane) => owners.get(pane),
    claim(pane, owner, info) {
      owners.set(pane, { owner, info })
    },
    release(pane, owner) {
      if (owners.get(pane)?.owner !== owner) return false
      owners.delete(pane)
      return true
    }
  }
}

/** Die Slots der Vorschau (`preview.show`). */
export const previewSlots = slotOwners()

/** Die Slots der Canvas (`canvas.show`). Der aktuelle Besitzer kann ein Verwerfen für dasselbe Dokument übernehmen. */
export const canvasSlots = slotOwners<(source: object, atWindow?: boolean) => boolean>()
