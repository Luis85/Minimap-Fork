import type { SavedDraft } from '../../../shared/sessions/native-draft'
import { editedId } from '../../../shared/sessions/native-queue-ids'
import type { Draft } from './native-queue'

type Row = SavedDraft['items'][number]
type Item = Draft['queue']['items'][number]

export function rememberQueue(queue: Draft['queue'], { items, revision }: Pick<SavedDraft, 'items' | 'revision'>) {
  // Die Oberfläche hat diese Aufträge nur zurückgestellt, nicht entfernt.
  const unconfirmed = new Set(queue.unconfirmed?.map((row) => row.id))
  queue.confirmed = { items: items.filter((row) => !unconfirmed.has(row.id)), revision }
}

/** Nach einem Wechsel ins Eingabefeld hat der gesendete Text eine eigene
 * Kennung. Entscheidend ist, ob eine hier noch sichtbare Zeile dort fehlt. */
export function missingQueueRow(queue: Draft['queue'], previous: Row[], stored: Row[]) {
  if (queue.sending) return false
  const visible = new Set(queue.items.map((row) => row.id))
  const current = new Set(stored.map((row) => row.id))
  return previous.some(({ id }) => visible.has(id) && !current.has(id))
}

/** Erst die bestätigte Sicherung bindet eine Bearbeitung an ihre neue Kennung.
 * Bei einer Kollision vergleicht der Chat weiter mit der zuletzt gesicherten Fassung. */
export function savingEdits(items: Item[], previous: Row[], rows: Row[]) {
  const before = new Map(previous.map((row) => [row.id, row.text]))
  const changes: { item: Item; old: string; id: string }[] = []
  for (const [index, item] of items.entries()) {
    const row = rows[index]!
    const old = before.get(row.id)
    if (!item.edited || item.attempted === row.id || old === undefined || old === row.text) continue
    const id = editedId(row.id)
    changes.push({ item, old: row.id, id })
    row.id = id
    item.savingId = true
  }
  return changes
}
