/**
 * Der Verlauf fürs Handy in fester Größe (remote-control/09): das Ende, Älteres seitenweise. Ein Transkript kann viele
 * MB groß sein; hinaus geht nur, was eine Seite fasst, und ohne Pfade des Rechners.
 */
import type { RemoteHistory } from '../../../shared/remote'
import type { HistoryEntry } from '../../../shared/session'

/** So viele Einträge und Zeichen (als JSON) hat eine Seite höchstens; ein Eintrag allein darf darüber liegen. */
export const PAGE_ENTRIES = 100
export const PAGE_CHARS = 60_000
/** So viel zeigt das Handy von einer Nachricht. */
export const MESSAGE_CHARS = 20_000

/** Ein voller Pfad ab zwei Teilen, auch hinter `=`, `file://` oder Anführungszeichen. Adressen (`https://…`) und `~/…` nicht. */
const fullPath =
  /(?:file:\/\/|(?<![\w.~/\\-]))(?:[a-z]:[\\/]|\\\\|\/(?!\/))(?:[^\s"'`;|&<>()\\/]+[\\/]+)+([^\s"'`;|&<>()\\/]*)/gi

/** Von einem vollen Pfad bleibt der letzte Teil: `/home/ich/notizen/a.md` wird zu `…/a.md`. */
export const withoutFullPaths = (target: string): string => target.replace(fullPath, '…/$1')

function shown(entry: HistoryEntry): HistoryEntry {
  if (entry.kind === 'tool') return entry.target ? { ...entry, target: withoutFullPaths(entry.target) } : entry
  if (entry.text.length <= MESSAGE_CHARS) return entry
  // Kein halbes Zeichenpaar vor der Auslassung.
  return { ...entry, text: entry.text.slice(0, MESSAGE_CHARS - 1).replace(/[\ud800-\udbff]$/, '') + '…' }
}

/** Die Seite, die vor dem Eintrag `before` endet, ohne Angabe die letzte. `from` zählt ab dem Anfang des Verlaufs. */
export function historyPage(history: readonly HistoryEntry[], before = history.length): RemoteHistory {
  const entries: HistoryEntry[] = []
  let from = Math.min(before, history.length)
  let chars = 0
  while (from > 0 && entries.length < PAGE_ENTRIES) {
    const entry = shown(history[from - 1]!)
    chars += JSON.stringify(entry).length
    if (entries.length && chars > PAGE_CHARS) break
    entries.push(entry)
    from--
  }
  return { from, entries: entries.reverse() }
}
