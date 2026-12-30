import { is, uuid } from 'valibot'
import { identifier } from '../../../shared/sessions/native-values'
import type { SavedDraft } from '../../../shared/sessions/native-draft'
import type { Draft } from './native-queue'

type Row = SavedDraft['items'][number]
type Item = Draft['queue']['items'][number]

// Eine neue Fassung braucht eine eigene Kennung für den Start. Für die Entwurfswahl
// müssen zwei Fenster weiterhin erkennen können, welchen Auftrag beide bearbeitet haben.
// Frühere Kennungen (in der App UUIDs) sind bereits der gemeinsame Ursprung.
const token = uuid()
function version(id: string) {
  const match = /^(edit|send):([^:]+):(.+)$/s.exec(id)
  if (match && is(token, match[2])) return { direct: match[1] === 'send', previous: match[3]! }
}

function queueOrigin(id: string): string {
  const edit = version(id)
  return edit ? queueOrigin(edit.previous) : id
}

export function editedId(id: string) {
  const next = crypto.randomUUID()
  const changed = `edit:${next}:${queueOrigin(id)}`
  // Auch ungewöhnlich lange Kennungen aus alten Entwürfen bleiben gültig (identifier).
  return is(identifier, changed) ? changed : next
}

/** Beim direkten Klick kann die vorherige Fassung noch auf der Platte stehen.
 * Die Quittung muss auch dann deren genaue Kennung ersetzen, nie die einer
 * konkurrierenden Bearbeitung. Für lange Kennungen zuerst regulär sichern. */
export function directEdit(id: string) {
  const changed = `send:${crypto.randomUUID()}:${id}`
  return is(identifier, changed) ? changed : undefined
}

export function includeReplaced(sent: Map<string, string>) {
  for (const [id, prompt] of sent) {
    const edit = version(id)
    if (edit?.direct && !sent.has(edit.previous)) sent.set(edit.previous, prompt)
  }
  return sent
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
