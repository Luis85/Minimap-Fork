/**
 * Die Quelle „Dateien“ (suche/04, Q12, Q19): Dateinamen aus dem Index im eigenen
 * Thread (`search.worker.ts`, Rangfolge aus `explorer/fuzzy.ts`, `.git` und
 * `node_modules` hinten). Den Index und das Öffnen bekommt sie als Argumente
 * (`use-file-source.ts`); Dateinamen sind nicht vertrauenswürdig.
 */
import { queryPieces } from '../../explorer/fuzzy'
import { visibleName } from '../../terminal/mention'
import type { OpenMode, SearchHit, SearchSource } from '../app-search'
import type { FileHit } from '../file-index'
import { nameParts } from '../name-parts'

export interface FileSourceInput {
  /** Die Treffer des Index zur Eingabe, die besten zuerst. */
  find(query: string, signal: AbortSignal): Promise<readonly FileHit[]>
  /** Öffnet die Datei in der Vorschau, hier oder daneben. */
  open(path: string, mode: OpenMode): void
}

/** Eine Zeile: der Name mit Hervorhebung, rechts der Ordner; ohne Kontext im Ordner der Umgebung. */
function hitOf({ path, name }: FileHit, pieces: readonly string[]): SearchHit {
  const folder = visibleName(path.slice(0, Math.max(0, path.lastIndexOf('/'))))
  return {
    id: path,
    source: 'files',
    parts: nameParts(name, pieces),
    icon: 'file',
    glyph: { file: name },
    context: folder || undefined,
    beside: true
  }
}

export function fileSource({ find, open }: FileSourceInput): SearchSource {
  return {
    id: 'files',
    search: async (query, signal) => {
      const pieces = queryPieces(query)
      return (await find(query, signal)).map((hit) => hitOf(hit, pieces))
    },
    open: (hit, mode) => open(hit.id, mode)
  }
}
