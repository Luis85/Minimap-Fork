/**
 * Was ein Import im Basisordner schon vorfindet (Spec anforderungen-importieren,
 * Entscheidungen 1 und 7): vorhandene Ordner, Epics, die Quellpfade früherer
 * Importe aus `imported_from` und wo sie liegen. Rein; gelesen wird im
 * Hauptprozess (`src/main/workflow/requirements-import.ts`).
 */
import type { WorkflowEpic } from '../model'
import { featureInfo, frontmatterField, normalize, scalar, splitMarkdown } from '../markdown'
import type { ImportExisting, ImportedPlace } from './plan-model'
import { importPath } from './source'

/** Das Feld, das einen Import kennzeichnet: der Pfad der Quelldatei relativ zur Quelle. */
export const IMPORTED_FROM = 'imported_from'

/** Was im Basisordner steht, so wie der Hauptprozess es liest. */
export interface ExistingBoard {
  /** Die Namen im Basisordner (Ordner und Dateien). */
  names: readonly string[]
  /** `spec.md` je Feature-Ordner. */
  specs: readonly { folder: string; text: string }[]
  tickets: readonly { feature: string; number: string; markdown: string; path?: string }[]
  epics: readonly Pick<WorkflowEpic, 'id' | 'title'>[]
}

/** Der Wert von `imported_from`, leer ohne. */
export function importedFrom(markdown: string): string {
  const value = frontmatterField(splitMarkdown(normalize(markdown)).frontmatter, IMPORTED_FROM)
  return typeof value === 'string' ? importPath(scalar(value)) : ''
}

/**
 * Der Stand für `planImport`. `withoutFeature`: der Titel des Features „Ohne
 * Feature“ in der Sprache der App. Ein Ordner mit diesem Titel ohne eigene
 * Quelle, in dem schon importierte Tickets liegen, nimmt weitere auf.
 */
export function importExisting(board: ExistingBoard, withoutFeature: string): ImportExisting {
  const places: Record<string, ImportedPlace> = {}
  const lastNumbers: Record<string, number> = {}
  const foldersWithImports = new Set<string>()
  for (const { folder, text } of board.specs) {
    const path = importedFrom(text)
    if (path) places[path] = { folder }
  }
  for (const { feature, number, markdown, path: file } of board.tickets) {
    lastNumbers[feature] = Math.max(lastNumbers[feature] ?? 0, Number(number))
    const path = importedFrom(markdown)
    if (!path) continue
    places[path] = { folder: feature, number, ...(file ? { file: file.split('/').at(-1) } : {}) }
    foldersWithImports.add(feature)
  }
  const rest = board.specs.find(
    ({ folder, text }) =>
      foldersWithImports.has(folder) && !importedFrom(text) && featureInfo(folder, text).title === withoutFeature
  )
  return {
    featureFolders: board.names,
    epics: board.epics,
    importedFrom: Object.keys(places),
    places,
    lastNumbers,
    withoutFeatureFolder: rest?.folder
  }
}
