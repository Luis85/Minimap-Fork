/** Begrenzt die Zeilen einer Momentaufnahme vor der Prüfung und Serialisierung der Antwort am Tor. */
import { replyBytes } from '../../shared/mcp/tool-content'

const MAX_ROWS = 200
const MAX_BYTES = 128 * 1024

export function snapshotRows<Row>() {
  const rows: Row[] = []
  let bytes = 0
  return {
    rows,
    /** Meldet, ob alle Zeilen ins Budget passten, und behält nur den Anfang. */
    append(source: Iterable<Row>): boolean {
      for (const row of source) {
        if (rows.length >= MAX_ROWS) return false
        // Das Komma mitzählen; für Texthülle und Metadaten bleibt reichlich Platz.
        bytes += replyBytes({ text: '', structured: row }) + 1
        if (bytes > MAX_BYTES) return false
        rows.push(row)
      }
      return true
    }
  }
}
