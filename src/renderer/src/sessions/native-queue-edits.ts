import type { SavedDraft } from '../../../shared/sessions/native-draft'
import { editedId } from '../../../shared/sessions/native-queue-ids'
import type { Draft } from './native-queue'

type Row = SavedDraft['items'][number]
type Item = Draft['queue']['items'][number]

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
