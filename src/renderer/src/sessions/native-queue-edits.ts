import type { SavedDraft } from '../../../shared/sessions/native-draft'
import type { Draft } from './native-queue'

type Row = SavedDraft['items'][number]
type Item = Draft['queue']['items'][number]

// Eine neue Fassung braucht eine eigene Kennung für den Start. Für die Entwurfswahl
// müssen zwei Fenster weiterhin erkennen können, welchen Auftrag beide bearbeitet haben.
// Frühere Kennungen (in der App UUIDs) sind bereits der gemeinsame Ursprung.
const version = /^edit:[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}:(.+)$/s
function queueOrigin(id: string) {
  return version.exec(id)?.[1] ?? id
}

export function editedId(id: string) {
  const next = crypto.randomUUID()
  const changed = `edit:${next}:${queueOrigin(id)}`
  // Auch ungewöhnlich lange Kennungen aus alten Entwürfen bleiben gültig (identifier).
  return changed.length <= 200 ? changed : next
}

/** Bei mehrdeutiger Zuordnung keine eigenständigen Einträge zusammenlegen. */
export function queueKeys(...lists: Row[][]) {
  const ambiguous = new Set<string>()
  for (const list of lists) {
    const seen = new Set<string>()
    for (const { id } of list) {
      const key = queueOrigin(id)
      if (seen.has(key)) ambiguous.add(key)
      seen.add(key)
    }
  }
  return (id: string) => {
    const key = queueOrigin(id)
    return ambiguous.has(key) ? id : key
  }
}

/** Erst die bestätigte Sicherung bindet eine Bearbeitung an ihre neue Kennung.
 * Bei einer Kollision vergleicht der Chat weiter mit der zuletzt gesicherten Fassung. */
export function savingEdits(items: Item[], previous: Row[], rows: Row[]) {
  const before = new Map(previous.map((row) => [row.id, row.text]))
  const changes: { item: Item; old: string; id: string }[] = []
  for (const [index, row] of rows.entries()) {
    const item = items[index]!
    const old = before.get(row.id)
    if (!item.edited || item.attempted === row.id || old === undefined || old === row.text) continue
    const id = editedId(row.id)
    changes.push({ item, old: row.id, id })
    row.id = id
    item.savingId = true
  }
  return changes
}
