/**
 * Kurztyp `database`: Datenmodell und Migrationsvorschlag (agent-driven-interactions/55, E11, komponenten.md
 * „database“). Der Agent nennt mindestens zwei Tabellen mit ID und Namen und die Zahl bestehender Zeilen der ersten
 * Tabelle. Der Nutzer schlägt eine neue Spalte in der ersten Tabelle vor: Name, Datentyp (`TEXT` oder `INTEGER`) und
 * ob sie Pflicht ist. Schlüssel und Beziehung folgen der festen Regel aus `compose-database.ts`.
 *
 * Die Antwort ist `{tableId, column, type, required, fill}`: `tableId` ist die erste Tabelle, `fill` der Füllwert für
 * bestehende Zeilen einer Pflichtspalte (`COLUMN_FILLS`), sonst `null`. Sie ist ein Vorschlag: kein SQL, keine
 * Verbindung zu einer Datenbank, keine Ausführung. Die SQL-Vorschau (`database-sql.ts`) zeigt nur die Oberfläche.
 *
 * Im App-Rahmen ist database ein Compose-Baum aus dem Blatt `column` (trägt Tabellen und Zeilen) und den Einzelwahlen
 * `type` und `required`. Der Füllwert steht nie im Entwurf, er folgt aus Typ und Pflicht; ein Wechsel von Pflicht zu
 * optional lässt so nichts zurück. Vorschau und Host rechnen die Antwort mit derselben Funktion (`databasePayloadOf`).
 */
import * as v from 'valibot'
import { isRecord } from '../../util/as-object'
import { localIdSchema } from '../ids'
import { breach, inputBreach, type Refusal } from '../reasons'
import { firstRepeat } from './choice'
import {
  COLUMN_FILLS,
  COLUMN_TYPES,
  columnProblem,
  columnTypeFits,
  databaseRowsSchema,
  databaseTablesSchema
} from './compose-database'
import { composePayloadOf, leafOf, type ComposeLeaf, type ComposeNode, type ComposeValues } from './compose-tree'
import type { QuickType } from './quick-type'

const databaseContent = v.strictObject({
  type: v.literal('database'),
  tables: databaseTablesSchema,
  rows: databaseRowsSchema
})

type DatabaseContent = v.InferOutput<typeof databaseContent>

const databaseAnswer = v.strictObject({
  tableId: localIdSchema,
  column: v.string(),
  type: v.picklist(COLUMN_TYPES),
  required: v.boolean(),
  fill: v.nullable(v.union([v.string(), v.number()]))
})

type DatabaseAnswer = v.InferOutput<typeof databaseAnswer>

/** Die Blatt-IDs des Baums; die Antwort trägt `required` als Wahrheitswert, der Entwurf als Option. */
export const DATABASE_FIELDS = { column: 'column', type: 'type', required: 'required' } as const

/** Die Optionen der Pflichtangabe im Entwurf. */
export const NULLABILITY = { required: 'required', optional: 'optional' } as const

const single = (id: string, options: readonly string[]): ComposeLeaf => ({
  kind: 'single',
  id,
  label: id,
  options: options.map((option) => ({ id: option, label: option }))
})

/** Der Baum, den der Baustein zeigt: der Spaltenname mit dem Datenmodell, Datentyp und Pflicht ohne Vorauswahl. */
export const databaseTreeOf = (content: Pick<DatabaseContent, 'tables' | 'rows'>): ComposeNode[] => [
  {
    kind: 'database',
    id: DATABASE_FIELDS.column,
    label: DATABASE_FIELDS.column,
    tables: content.tables,
    rows: content.rows
  },
  single(DATABASE_FIELDS.type, COLUMN_TYPES),
  single(DATABASE_FIELDS.required, Object.values(NULLABILITY))
]

/** Der Füllwert zu Typ und Pflicht: der feste Wert des Typs, ohne Pflicht `null`. */
const fillOf = (type: DatabaseAnswer['type'], required: boolean) => (required ? COLUMN_FILLS[type] : null)

/**
 * Die Antwort zu einem Entwurf: erste Tabelle, Spalte, Typ, Pflicht und der Füllwert daraus; `undefined`, solange
 * Name, Typ oder Pflicht fehlt oder der Name gesperrt ist. Dieselbe Rechnung im Host, im Rahmen und in der Vorschau.
 */
export function databasePayloadOf(nodes: readonly ComposeNode[], values: unknown): DatabaseAnswer | undefined {
  const payload = composePayloadOf(nodes, values)
  const leaf = leafOf(nodes, DATABASE_FIELDS.column)
  if (!payload || leaf?.kind !== 'database') return undefined
  const { column, type } = payload
  const [target] = leaf.tables
  if (typeof column !== 'string' || !columnTypeFits(type) || !target) return undefined
  const required = payload[DATABASE_FIELDS.required] === NULLABILITY.required
  return { tableId: target.id, column, type, required, fill: fillOf(type, required) }
}

/** Was eine Antwort falsch macht: Form, fremde Tabelle, gesperrter Name, Füllwert, der nicht zu Typ und Pflicht passt. */
function answerProblem(content: DatabaseContent, payload: unknown, base: string): Refusal<'invalid_input'> | undefined {
  const read = v.safeParse(databaseAnswer, payload)
  if (!read.success) return inputBreach(read.issues, base)
  const { tableId, column, type, required, fill } = read.output
  if (tableId !== content.tables[0]?.id) return breach(`${base}/tableId`, 'known_option')
  const blocked = columnProblem(column)
  if (blocked) return breach(`${base}/column`, blocked)
  return fill === fillOf(type, required) ? undefined : breach(`${base}/fill`, 'invalid_value')
}

export const databaseType: QuickType<'database', DatabaseContent> = {
  type: 'database',
  content: databaseContent,
  rules(content) {
    const twice = firstRepeat(content.tables.map((table) => table.id))
    return twice === undefined ? undefined : breach(`/content/tables/${twice}/id`, 'unique_ids')
  },
  title: () => undefined,
  checkAnswer: answerProblem,
  fitsSchema: () => false,
  frame: (content) => ({ question: { id: 'values', options: [] }, compose: databaseTreeOf(content) }),
  answer: (content, selection) =>
    isRecord(selection) ? databasePayloadOf(databaseTreeOf(content), selection['values']) : undefined,
  valuesOf(content, payload): ComposeValues | undefined {
    const read = v.safeParse(databaseAnswer, payload)
    if (!read.success || answerProblem(content, payload, '')) return undefined
    const { column, type, required } = read.output
    return { column, type, required: required ? NULLABILITY.required : NULLABILITY.optional }
  }
}
