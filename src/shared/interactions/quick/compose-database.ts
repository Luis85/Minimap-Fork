/**
 * Das Blatt „Datenmodell“ im Compose-Baum (agent-driven-interactions/55, komponenten.md „database“): die Tabellen,
 * die der Agent nennt, und die Zahl bestehender Zeilen der ersten Tabelle. Der Wert ist der Name der neuen Spalte.
 *
 * Schlüssel nach fester Regel, weil das Kurzformat (`quick.mjs`) nur Tabellen mit ID und Namen trägt: Jede Tabelle hat
 * den Primärschlüssel `id`; die erste Tabelle bekommt die neue Spalte, jede weitere verweist mit einem Fremdschlüssel
 * auf deren `id` (eins zu viele). Belegt ist in der ersten Tabelle damit der Name `id`.
 *
 * Ein Spaltenname beginnt mit einem Kleinbuchstaben, danach Kleinbuchstaben, Ziffern oder Unterstrich, zusammen
 * höchstens 63 Zeichen (die Grenze von PostgreSQL für Bezeichner). Als Entwurf passt jeder einzeilige Text, damit der
 * Nutzer einen halb getippten Namen behält; als Antwort nur ein gültiger, freier Name.
 *
 * Das Blatt zeigt nur: Minimap verbindet sich mit keiner Datenbank und führt kein SQL aus. Ohne Import aus
 * `compose-tree.ts` (kein Kreis): Die Form bekommt das ID-Schema des Baums übergeben.
 */
import * as v from 'valibot'
import { filledText, localIdSchema } from '../ids'
import { textDraftFits } from './compose-text'

/** Die Datentypen der neuen Spalte, wie sie in der Antwort und im SQL stehen. */
export const COLUMN_TYPES = ['TEXT', 'INTEGER'] as const
export type ColumnType = (typeof COLUMN_TYPES)[number]

/** Der Füllwert je Datentyp für bestehende Zeilen einer Pflichtspalte; fest und in jeder Sprache derselbe. */
export const COLUMN_FILLS = { TEXT: '', INTEGER: 0 } as const satisfies Record<ColumnType, string | number>

/** Der Primärschlüssel jeder Tabelle; in der ersten Tabelle damit ein belegter Spaltenname. */
export const PRIMARY_KEY = 'id'

const DATABASE_LIMITS = { tables: 50, text: 2_000 } as const

/** Die Tabellen, wie Inhalt und Blatt sie tragen: 2 bis 50, je ID und Name als Text. */
export const databaseTablesSchema = v.pipe(
  v.array(v.strictObject({ id: localIdSchema, label: filledText(DATABASE_LIMITS.text) })),
  v.minLength(2),
  v.maxLength(DATABASE_LIMITS.tables)
)

/** Die Zahl bestehender Zeilen der ersten Tabelle: ganz, ab 0. */
export const databaseRowsSchema = v.pipe(
  v.number(),
  v.safeInteger(),
  v.minValue(0),
  v.maxValue(Number.MAX_SAFE_INTEGER)
)

/** Das Blatt mit dem ID-Schema des Baums. */
export const databaseLeafSchema = <T extends v.GenericSchema<string, string>>(id: T) =>
  v.strictObject({
    kind: v.literal('database'),
    id,
    label: filledText(200),
    tables: databaseTablesSchema,
    rows: databaseRowsSchema,
    optional: v.exactOptional(v.boolean())
  })

const COLUMN_NAME = /^[a-z][a-z0-9_]{0,62}$/

/** Was einen Spaltennamen sperrt: `pattern` (Form), `unique_ids` (in der ersten Tabelle belegt), sonst nichts. */
export function columnProblem(name: string): 'pattern' | 'unique_ids' | undefined {
  if (!COLUMN_NAME.test(name)) return 'pattern'
  return name === PRIMARY_KEY ? 'unique_ids' : undefined
}

/** Ob ein Wert als Entwurf passt: ein einzeiliger Text, auch ein ungültiger Name. */
export const columnDraftFits = (value: unknown): boolean => textDraftFits({ singleLine: true }, value)

/** Ob ein Wert als Antwort passt: ein gültiger, freier Spaltenname. */
export const columnFits = (value: unknown): value is string =>
  typeof value === 'string' && columnProblem(value) === undefined

/** Ob ein Wert ein angebotener Datentyp ist. */
export const columnTypeFits = (value: unknown): value is ColumnType => COLUMN_TYPES.some((type) => type === value)
