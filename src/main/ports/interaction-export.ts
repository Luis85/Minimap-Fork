/**
 * Ports des Exports einer Interaktion (agent-driven-interactions/24; Q40): PDF und PNG aus dem HTML des Exportstands
 * darstellen und eine gewählte Zieldatei atomar ersetzen. Umgesetzt in `adapters/electron/export-renderer.ts` und
 * `adapters/node-files/export-file.ts`; Tests reichen Fakes hinein.
 */
import type { Refusal } from '../../shared/interactions/reasons'

export interface ExportRenderer {
  /**
   * Stellt das HTML ohne Skript, ohne Netz und ohne App-Brücke dar und gibt die Bytes als PDF oder PNG zurück.
   * Scheitert die Darstellung oder dauert sie zu lange, `unavailable`.
   */
  render(html: string, format: 'pdf' | 'png'): Promise<{ bytes: Uint8Array } | Refusal<'unavailable'>>
}

export interface ExportFiles {
  /**
   * Schreibt die Bytes nach `path` über eine Temp-Datei im selben Ordner und Umbenennen: Eine bestehende Datei ist
   * danach ganz ersetzt oder, bei jedem Fehler, unverändert; eine Temp-Datei bleibt nicht liegen.
   */
  write(path: string, bytes: Uint8Array): Promise<{ written: true } | Refusal<'unavailable'>>
}
