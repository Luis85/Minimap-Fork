/**
 * Findet die Boards eines Bereichs (Entscheidung 2): jede `*.canvas` unter der
 * Wurzel, an ihrem Ort, ohne sie zu verschieben oder zu lesen. Verweisen folgt
 * die Suche nicht (sie führen hinaus oder im Kreis). Ausgelassen werden
 * `node_modules` und verborgene Ordner außer `.minimap`. Die Suche hat Grenzen;
 * wer sie erreicht, bekommt `truncated`.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { EnvironmentFiles } from '../ports/environment-files'

/** So viele Boards und Ordner nimmt die Suche höchstens. */
const MAX_BOARDS = 2_000
const MAX_FOLDERS = 10_000

const CANVAS = '.canvas'

/** Ist der Eintrag eine Canvas-Datei (nach ihrem Namen)? */
export const isCanvasEntry = (entry: string): boolean => entry.toLowerCase().endsWith(CANVAS)

/** Der Name eines Boards: der Dateiname ohne `.canvas`. */
export function boardName(entry: string): string {
  const file = entry.split('/').pop() ?? entry
  return isCanvasEntry(file) ? file.slice(0, -CANVAS.length) : file
}

const skipped = (name: string): boolean => name === 'node_modules' || (name.startsWith('.') && name !== '.minimap')

export interface FoundBoards {
  paths: EntryPath[]
  truncated: boolean
}

/** Die Canvas-Dateien unter `root`, sortiert; eine fehlende Wurzel hat keine. */
export async function findBoards(files: EnvironmentFiles, root: AbsolutePath): Promise<FoundBoards> {
  const paths: EntryPath[] = []
  const folders: EntryPath[] = [ROOT_ENTRY]
  let visited = 0
  let truncated = false
  while (folders.length > 0) {
    if (visited >= MAX_FOLDERS || paths.length >= MAX_BOARDS) {
      truncated = true
      break
    }
    const folder = folders.shift() ?? ROOT_ENTRY
    visited++
    const entries = await files.list(root, folder)
    if (!Array.isArray(entries)) continue
    for (const { name, kind } of entries) {
      const entry = childEntry(folder, name)
      if (entry === undefined) continue
      if (kind === 'folder' && !skipped(name)) folders.push(entry)
      else if (kind === 'file' && isCanvasEntry(name)) paths.push(entry)
    }
  }
  if (paths.length > MAX_BOARDS) truncated = true
  return { paths: paths.slice(0, MAX_BOARDS).sort(), truncated }
}
