/** Die Kennungen bearbeiteter und wiederhergestellter Aufträge behalten ihren gemeinsamen Ursprung. */
import { is, pipe, string, uuid } from 'valibot'
import { identifier } from './native-values'
import type { SavedDraft } from './native-draft'

type Row = SavedDraft['items'][number]

// Eine neue Fassung braucht eine eigene Kennung für den Start. Für die Entwurfswahl
// müssen zwei Fenster weiterhin erkennen können, welchen Auftrag beide bearbeitet haben.
// Frühere Kennungen (in der App UUIDs) sind bereits der gemeinsame Ursprung.
const token = pipe(string(), uuid())
function version(id: string) {
  const match = /^(edit|send|recover):([^:]+):(.+)$/s.exec(id)
  if (match && is(token, match[2])) return { kind: match[1], previous: match[3]! }
}

/** Gemeinsamer Ursprung der Fassungen einer Warteschlangenzeile, auch nach mehreren Bearbeitungen. */
export function queueOrigin(id: string): string {
  const edit = version(id)
  return edit ? queueOrigin(edit.previous) : id
}

/** Auch nach erneutem Öffnen darf eine übernommene Altfassung nur auf einen eigenen Klick starten. */
export function manualStart(id: string): boolean {
  const edit = version(id)
  return edit?.kind === 'recover' || (edit?.kind === 'send' && manualStart(edit.previous))
}

export function editedId(id: string, manual = manualStart(id)) {
  const next = crypto.randomUUID()
  const changed = `${manual ? 'recover' : 'edit'}:${next}:${queueOrigin(id)}`
  // Auch ungewöhnlich lange Kennungen aus alten Entwürfen bleiben gültig (identifier).
  if (is(identifier, changed)) return changed
  return manual ? `recover:${next}:${crypto.randomUUID()}` : next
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
    if (edit?.kind === 'send' && !sent.has(edit.previous)) sent.set(edit.previous, prompt)
  }
  return sent
}

// Beim direkten Klick kann die vorherige Fassung weiterhin in der Warteschlange
// stehen, auch neben einer ausdrücklich wiederhergestellten Fassung desselben Ursprungs.
function stillQueued(items: Row[], id: string): boolean {
  if (items.some((row) => row.id === id)) return true
  const edit = version(id)
  return edit?.kind === 'send' && stillQueued(items, edit.previous)
}

// Eine Quittung für den Sofortstart ersetzt nur dessen direkten Vorgänger.
// Eine weitere, eigenständig gespeicherte Fassung bleibt bedienbar.
function directSource(id: string): string {
  const edit = version(id)
  return edit?.kind === 'send' ? directSource(edit.previous) : id
}

/** Ein anderes Fenster kann die Warteschlange noch vor einer Ablehnung gelesen
 * haben. Die alte Kennung darf neben der angehaltenen Fassung nicht starten.
 * Eine noch vorhandene Zeile oder ein bereits quittierter Start bleibt eigenständig. */
export function replacedByPause(
  draft: SavedDraft | undefined,
  commandId: string,
  history: readonly { commandId: string }[]
) {
  if (history.some((turn) => turn.commandId === commandId)) return false
  if (draft && stillQueued(draft.items, commandId)) {
    const source = directSource(commandId)
    return manualStart(source) && history.some((turn) => directSource(turn.commandId) === source)
  }
  const origin = queueOrigin(commandId)
  const paused = (id: string) => manualStart(id) && queueOrigin(id) === origin
  // Nach erfolgreichem Versand steht die neue Kennung nur noch im Verlauf.
  return draft?.items.some(({ id }) => paused(id)) || history.some((turn) => paused(turn.commandId))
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
