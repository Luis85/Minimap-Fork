/**
 * Was der App-Rahmen am Datenmodell ableitet (agent-driven-interactions/55): Tabellen mit Schlüsseln und Beziehung
 * als Datensatz der Datensicht aus 37, der Zustand des getippten Spaltennamens als Wort, Beispieldaten und SQL-Vorschau
 * zum fertigen Vorschlag und die Vorschau des Entwurfs. Alles rechnet mit derselben Antwort, die der Host bekommt
 * (`databasePayloadOf`); nichts hier verbindet sich mit einer Datenbank oder führt SQL aus.
 */
import type { Dataset } from '../../../shared/datasets/dataset'
import { currentLocale } from '../composables/use-i18n'
import type { InteractionMessages } from '../../../shared/i18n/de/interactions'
import type { FrameItem } from '../../../shared/interactions/frame'
import {
  COLUMN_TYPES,
  columnProblem,
  columnTypeFits,
  PRIMARY_KEY
} from '../../../shared/interactions/quick/compose-database'
import {
  leafOf,
  type ComposeLeaf,
  type ComposeNode,
  type ComposeValues
} from '../../../shared/interactions/quick/compose-tree'
import { DATABASE_FIELDS, databasePayloadOf, NULLABILITY } from '../../../shared/interactions/quick/database'
import { sqlLiteral } from '../../../shared/interactions/quick/database-sql'
import type { QuickOption } from '../../../shared/interactions/quick/quick-type'

export type DatabaseLeaf = ComposeLeaf & { kind: 'database' }
type DatabaseWords = InteractionMessages['database']
type Proposal = NonNullable<ReturnType<typeof databasePayloadOf>>

/** So viele Beispielzeilen zeigt die Vorschau höchstens. */
const SAMPLE_ROWS = 3

/** Ob die Frage ein Datenmodell ist (eigene Vorschau). */
export const isDatabaseBlock = (item: FrameItem): boolean => item.block === 'database'

/** Das Blatt mit Tabellen und Zeilen; `undefined`, wenn der Baum keins trägt. */
export function databaseLeafOf(nodes: readonly ComposeNode[]): DatabaseLeaf | undefined {
  const leaf = leafOf(nodes, DATABASE_FIELDS.column)
  return leaf?.kind === 'database' ? leaf : undefined
}

/** Die Tabellen als Datensatz: je Tabelle Name, Schlüssel und Beziehung zur ersten Tabelle. */
export function schemaDataset(leaf: DatabaseLeaf, words: DatabaseWords): Dataset {
  const [target, ...others] = leaf.tables
  const primary = words.primaryKey(PRIMARY_KEY)
  const rows = target
    ? [
        {
          rowId: target.id,
          cells: [target.label, primary, others.map((table) => words.toMany(table.label)).join(', ')]
        },
        ...others.map((table) => ({
          rowId: table.id,
          cells: [table.label, `${primary}, ${words.foreignKey(target.label, PRIMARY_KEY)}`, words.toOne(target.label)]
        }))
      ]
    : []
  return {
    title: words.schema,
    columns: [
      { key: 'table', label: words.table, kind: 'text' },
      { key: 'keys', label: words.keys, kind: 'text' },
      { key: 'relation', label: words.relation, kind: 'text' }
    ],
    rows,
    sources: []
  }
}

/** Der Zustand eines getippten Namens als Wort; ein leeres Feld hat keinen. */
export function columnStateWord(value: unknown, words: DatabaseWords): string | undefined {
  if (typeof value !== 'string' || value === '') return undefined
  return words.columnStates[columnProblem(value) ?? 'free']
}

/** Die Datentypen als Optionen in fester Reihenfolge, ohne Empfehlung. */
export const typeOptions = (): QuickOption[] => COLUMN_TYPES.map((type) => ({ id: type, label: type }))

/** Die Pflichtangabe als Optionen, ohne Vorauswahl. */
export const nullabilityOptions = (words: DatabaseWords): QuickOption[] =>
  Object.values(NULLABILITY).map((id) => ({ id, label: words.nullabilities[id] }))

/** Der Füllwert, wie ihn SQL schreibt; ohne Pflicht `NULL`. */
export const fillWord = (fill: Proposal['fill']): string => (fill === null ? 'NULL' : sqlLiteral(fill))

/** Die Zahl bestehender Zeilen in der Sprache der App. */
export const rowsWord = (rows: number): string => new Intl.NumberFormat(currentLocale()).format(rows)

/** Bestehende Zeilen nach der Migration als Beispiel: höchstens drei, mit dem Wert der neuen Spalte. */
export function sampleDataset(proposal: Proposal, rows: number, words: DatabaseWords): Dataset {
  const count = Math.min(rows, SAMPLE_ROWS)
  return {
    title: words.sample,
    columns: [
      { key: PRIMARY_KEY, label: PRIMARY_KEY, kind: 'number' },
      { key: 'column', label: proposal.column, kind: 'text' }
    ],
    rows: Array.from({ length: count }, (_, index) => ({
      rowId: String(index + 1),
      cells: [index + 1, fillWord(proposal.fill)]
    })),
    sources: []
  }
}

const textOf = (values: ComposeValues, id: string): string => {
  const value = values[id]
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * Die Vorschau des Datenmodells: Tabelle, Spalte, Datentyp, Pflicht und, sobald der Vorschlag vollständig ist, der
 * Füllwert aus derselben Rechnung wie die Antwort. Ohne Eingabe `undefined`.
 */
export function databasePreviewOf(
  item: FrameItem,
  words: InteractionMessages,
  values = item.values
): string | undefined {
  const leaf = databaseLeafOf(item.compose ?? [])
  if (!leaf || !values || Object.keys(values).length === 0) return undefined
  const proposal = databasePayloadOf(item.compose ?? [], values)
  const unset = words.compose.unset
  const type = values[DATABASE_FIELDS.type]
  const nullability = values[DATABASE_FIELDS.required]
  const w = words.database
  return words.listed([
    words.field(w.table, leaf.tables[0]?.label ?? ''),
    words.field(w.columnName, textOf(values, DATABASE_FIELDS.column) || unset),
    words.field(w.type, columnTypeFits(type) ? type : unset),
    words.field(
      w.nullability,
      nullability === NULLABILITY.required || nullability === NULLABILITY.optional
        ? w.nullabilities[nullability]
        : unset
    ),
    ...(proposal ? [words.field(w.fill, fillWord(proposal.fill))] : [])
  ])
}
