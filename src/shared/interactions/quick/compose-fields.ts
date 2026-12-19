/**
 * Zwei Blattarten des Compose-Baums für strukturierte Angaben (agent-driven-interactions/45): `text`, ein
 * Textfeld (einzeilig, mit `multiline` mehrzeilig), und `many`, eine Mehrfachauswahl aus angebotenen Einträgen.
 * Die Kurztypen sources, bug und handoff bauen ihren Baustein daraus; ein Compose-Baum darf sie ebenso tragen.
 *
 * Ein Entwurf darf leer sein, damit der Nutzer ein Feld leeren oder die letzte Wahl abwählen kann (`fieldValueFits`).
 * Erst die Antwort verlangt bei einem Pflichtblatt ein sichtbares Zeichen bzw. mindestens einen Eintrag
 * (`blankFieldRule`). Text bleibt, wie er geschrieben ist: kein Trimmen, Zeilenumbrüche bleiben, und gezeigt wird
 * er nur als Text, nie als HTML oder Befehl.
 *
 * Eigene Datei ohne Import aus `compose-tree.ts`, damit kein Importkreis entsteht.
 */
import * as v from 'valibot'
import { filledText, localIdSchema } from '../ids'

/** Höchstens so lang ist ein einzeiliges, so lang ein mehrzeiliges Feld; so viele Einträge hat eine Mehrfachauswahl. */
export const FIELD_LIMITS = { line: 200, notes: 4_000, options: 50 } as const

/** Wie `nodeId` im Baum: kein Name, den jedes Objekt erbt, denn die ID ist Schlüssel der Werte. */
const fieldId = v.pipe(
  localIdSchema,
  v.check((id) => !(id in Object.prototype))
)
const label = filledText(200)
const optional = v.exactOptional(v.boolean())

export const textLeafSchema = v.strictObject({
  kind: v.literal('text'),
  id: fieldId,
  label,
  multiline: v.exactOptional(v.boolean()),
  optional
})

export const manyLeafSchema = v.strictObject({
  kind: v.literal('many'),
  id: fieldId,
  label,
  options: v.pipe(
    v.array(v.strictObject({ id: localIdSchema, label, description: v.exactOptional(filledText(2_000)) })),
    v.minLength(1),
    v.maxLength(FIELD_LIMITS.options)
  ),
  optional
})

export type FieldLeaf = v.InferOutput<typeof textLeafSchema> | v.InferOutput<typeof manyLeafSchema>

const BREAK = /[\r\n]/

/** Ob ein Wert als Entwurf passt, auch leer: Text in seiner Länge (einzeilig ohne Umbruch), sonst angebotene IDs je einmal. */
export function fieldValueFits(leaf: FieldLeaf, value: unknown): boolean {
  if (leaf.kind === 'text') {
    if (typeof value !== 'string') return false
    if (!leaf.multiline && BREAK.test(value)) return false
    return value.length <= (leaf.multiline ? FIELD_LIMITS.notes : FIELD_LIMITS.line)
  }
  return (
    Array.isArray(value) &&
    new Set(value).size === value.length &&
    value.every((id) => leaf.options.some((option) => option.id === id))
  )
}

/** Die Regel, die ein leerer Wert eines Pflichtblatts als Antwort bricht; `undefined`, wenn er reicht. */
export function blankFieldRule(leaf: FieldLeaf, value: unknown): 'not_empty' | 'too_few' | undefined {
  if (leaf.optional) return undefined
  if (leaf.kind === 'text') return typeof value === 'string' && /\S/.test(value) ? undefined : 'not_empty'
  return Array.isArray(value) && value.length > 0 ? undefined : 'too_few'
}
