import { nextTick, watch } from 'vue'
import type { PrAction, PullRequest } from '../../../shared/pull-requests'
import { awaitsList, conflictOf, editedValue, type PrField } from '../pull-requests/edits'
import { usePullRequestsStore } from '../stores/pull-requests'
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
 * Felder einer Akte in einem Formular bearbeiten (REL-154). Ein Feld ohne Eingabe folgt der Akte, außer in einem
 * geöffneten Formular (`open` in `stores/pr-edits.ts`). Wartet eine fremde Änderung auf eine Wahl, speichert `save` nicht,
 * sondern führt zur Karte in `form` (`PrEditConflict`).
 */
export function usePrEdits(pr: () => PullRequest, change: (action: PrAction) => Promise<boolean>) {
  const store = usePrEditsStore()
  const requests = usePullRequestsStore()
  const value = (field: PrField) => editedValue(store.editsOf(pr().id), field, pr())
  const input = (field: PrField, to: string) => store.input(pr(), field, to)

  async function save(fields: readonly PrField[], action: PrAction, form: Element | null): Promise<boolean> {
    const { id } = pr()
    if (awaitsList(pr())) {
      requests.problem ??= 'stale'
      return false
    }
    if (fields.some((field) => conflictOf(store.editsOf(id), field, pr()))) {
      await focusNextEdit(form)
      return false
    }
    const here = requests.staysHere()
    const opened = requests.selection
    const complete = store.beginSave(id, fields, action)
    if (!(await change(action)) || !complete()) return false
    const confirmed = store.editsOf(id)
    // Ein konkurrierender Abruf kann eine Nachlese erfordern. Erst danach über das Schließen entscheiden.
    if (here() && requests.loading) {
      await new Promise<void>((resolve) => {
        watch(
          () => requests.loading,
          () => resolve(),
          { flush: 'sync', once: true }
        )
      })
    }
    if (!here() || opened !== requests.selection) return false
    const current = store.editsOf(id)
    if (fields.some((field) => current[field] !== confirmed[field])) return false
    // Ein schon wieder anderer Stand braucht eine Wahl. Das Formular bleibt dafür offen.
    const now = requests.items.find((item) => item.id === id)
    return !!now && !awaitsList(now) && !fields.some((field) => conflictOf(current, field, now))
  }
  return { value, input, save }
}
