import * as v from 'valibot'
import { identifier } from '../native-values'
import { blockText, defineBlock } from './envelope'

const column = v.strictObject({
  key: identifier,
  label: blockText(200),
  /** Die Einheit gilt für jede Zahl der Spalte, in Tabelle, Diagramm und Export. */
  unit: v.optional(blockText(40)),
  kind: v.picklist(['text', 'number'])
})

/** Ein fehlender Wert ist `null`, nie ein Ersatzwert. */
const cell = v.nullable(
  v.union([
    v.pipe(
      v.number(),
      v.check((value: number) => Number.isFinite(value))
    ),
    v.pipe(v.string(), v.maxLength(2000))
  ])
)

const source = v.strictObject({
  sourceId: identifier,
  /** Eine Beschriftung wie ein Dateiname, nie ein Ziel zum Öffnen. */
  label: blockText(500),
  revision: v.optional(identifier)
})

/**
 * Der Beleg einer Zeile. Er nennt die Quelle nur über ihre ID; ob sie bekannt ist und die Revision passt,
 * entscheidet die Ansicht. Ein Feld „geprüft“ gibt es bewusst nicht.
 */
const evidence = v.strictObject({
  sourceId: identifier,
  revision: v.optional(identifier),
  location: v.optional(blockText(500)),
  excerpt: v.optional(blockText(4000))
})

const row = v.strictObject({
  rowId: identifier,
  cells: v.pipe(v.array(cell), v.maxLength(24)),
  evidence: v.optional(evidence)
})

/**
 * Eine Datensicht aus Spalten mit Einheit, Zeilen mit Beleg und den genannten Quellen. Tabelle, Diagramm und
 * Export zeigen dieselben Zeilen; das Diagramm ist nur eine zweite Ansicht. Was mehrere Felder betrifft, prüft
 * `dataFits` (eingehängt in `index.ts`, weil eine Variante nur reine Objekte nimmt).
 */
export const dataBlock = defineBlock('data', {
  title: blockText(300),
  columns: v.pipe(v.array(column), v.minLength(1), v.maxLength(24)),
  rows: v.pipe(v.array(row), v.maxLength(1000)),
  sources: v.pipe(v.array(source), v.maxLength(50)),
  chart: v.optional(v.strictObject({ label: identifier, value: identifier }))
})

type DataShape = Pick<v.InferOutput<typeof dataBlock>, 'columns' | 'rows' | 'sources' | 'chart'>

const fits = (value: unknown, kind: 'text' | 'number') =>
  value === null || typeof value === (kind === 'number' ? 'number' : 'string')

const unique = (ids: readonly string[]) => new Set(ids).size === ids.length

/**
 * Eindeutige Spalten, Zeilen und Quellen, je Zeile eine Zelle der passenden Art je Spalte, das Diagramm über
 * eine Zahlenspalte.
 */
export function dataFits({ columns, rows, sources, chart }: DataShape) {
  const ids = [columns.map((item) => item.key), rows.map((item) => item.rowId), sources.map((item) => item.sourceId)]
  if (!ids.every(unique)) return false
  const kinds = columns.map((item) => item.kind)
  const wellFormed = (cells: readonly unknown[]) =>
    cells.length === kinds.length && cells.every((value, index) => fits(value, kinds[index]!))
  if (!rows.every((item) => wellFormed(item.cells))) return false
  if (!chart) return true
  const label = columns.some((item) => item.key === chart.label)
  return label && columns.find((item) => item.key === chart.value)?.kind === 'number'
}
