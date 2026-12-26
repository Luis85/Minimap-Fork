import { nextTick } from 'vue'
import type { PrAction, PullRequest } from '../../../shared/pull-requests'
import { conflictOf, editedValue, type PrEdits, type PrField } from '../pull-requests/edits'
import { usePrEditsStore } from '../stores/pr-edits'

/** Zum nächsten offenen Konflikt im Formular, sonst zum Speichern. Nie auf eine Wahl: Ein zweites Enter träfe sie. */
export async function focusNextEdit(form: Element | null): Promise<void> {
  await nextTick()
  // Gibt es nach „Übernehmen“ nichts zu speichern, ist der Knopf gesperrt; dann gilt das Feld.
  const places = ['.pr-edit-conflict', 'button:not([type=button], :disabled)', 'input, textarea']
  const next = places.map((place) => form?.querySelector<HTMLElement>(place)).find(Boolean)
  next?.focus({ preventScroll: true })
  next?.scrollIntoView({ block: 'nearest' })
}

/**
 * Felder einer Akte in einem Formular bearbeiten (REL-154). Ein Feld ohne Eingabe folgt der Akte; ist es außen und hier
 * verschieden geändert, speichert `save` nicht, sondern führt zur Karte in `form` (`PrEditConflict`).
 */
export function usePrEdits(pr: () => PullRequest, change: (action: PrAction) => Promise<boolean>) {
  const store = usePrEditsStore()
  const value = (field: PrField) => editedValue(store.editsOf(pr().id), field, pr())
  const input = (field: PrField, to: string) => store.input(pr(), field, to)
  const inConflict = (fields: readonly PrField[]) =>
    fields.some((field) => conflictOf(store.editsOf(pr().id), field, pr()))

  async function save(fields: readonly PrField[], action: PrAction, form: Element | null): Promise<boolean> {
    const { id } = pr()
    if (inConflict(fields)) {
      await focusNextEdit(form)
      return false
    }
    const edits = store.editsOf(id)
    const sent: PrEdits = Object.fromEntries(fields.flatMap((field) => (edits[field] ? [[field, edits[field]]] : [])))
    if (!(await change(action))) return false
    store.saved(id, sent)
    return true
  }
  return { value, input, inConflict, save }
}
