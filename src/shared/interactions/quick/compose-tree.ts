/**
 * Der Compose-Grundbaum (agent-driven-interactions/11, vertrag.md „Compose verwendet einen typisierten
 * Komponentenbaum mit stabilen IDs“, Q61): oben eine Liste von Knoten; ein Knoten ist ein Blatt (Auswahl,
 * Ranking, Slider) oder ein Schrittknoten, dessen Schritte nur Blätter tragen. Tiefer geht es nicht, Schritte in
 * Schritten gibt es nicht. Alle IDs (Knoten, Schritte, Blätter) sind im ganzen Baum eindeutig; ein Blatt ist
 * Pflicht, außer es heißt `optional`.
 *
 * Die Antwort ist ein Objekt mit einem Wert je Blatt-ID: bei der Auswahl die Option, beim Ranking alle Einträge
 * in der gewählten Reihenfolge, beim Slider eine ganze Zahl auf seinem Raster. Ein unberührtes Ranking oder ein
 * unberührter Slider ist keine Antwort: Es gibt keine Vorauswahl, auch keine Standardreihenfolge.
 *
 * Gestaltet in Ticket 11 (vom Writer festgelegt, im Bericht genannt); der Baum trägt keine Pfade, kein HTML und
 * keinen Code.
 */
import * as v from 'valibot'
import { filledText, localIdSchema } from '../ids'
import { compareFits, compareLeafOf } from './compare-leaf'
import { blankFieldRule, fieldValueFits, manyLeafSchema, textLeafSchema } from './compose-fields'

/**
 * Eine ID, die als Schlüssel der Werte dient: kein Name, den jedes Objekt schon erbt (`__proto__`, `constructor`,
 * `toString` …), sonst läse `values[id]` ein geerbtes Glied statt eines Werts.
 */
const nodeId = v.pipe(
  localIdSchema,
  v.check((id) => !(id in Object.prototype))
)

/** Höchstens so viele Blätter hat ein Baum, so viele Knoten oben und so viele Schritte ein Schrittknoten. */
export const COMPOSE_LIMITS = { leaves: 20, nodes: 20, steps: 10, options: 20, sliderPositions: 1_000 } as const

const label = filledText(200)
const optional = v.exactOptional(v.boolean())
const item = v.strictObject({ id: localIdSchema, label, description: v.exactOptional(filledText(2_000)) })
const listOf = <T extends v.GenericSchema>(entry: T, min: number, max: number) =>
  v.pipe(v.array(entry), v.minLength(min), v.maxLength(max))
const whole = v.pipe(v.number(), v.safeInteger())

const choiceLeaf = v.strictObject({
  kind: v.literal('choice'),
  id: nodeId,
  label,
  options: listOf(item, 2, COMPOSE_LIMITS.options),
  recommendedId: v.exactOptional(localIdSchema),
  optional
})

const rankingLeaf = v.strictObject({
  kind: v.literal('ranking'),
  id: nodeId,
  label,
  items: listOf(item, 2, COMPOSE_LIMITS.options),
  optional
})

const sliderLeaf = v.strictObject({
  kind: v.literal('slider'),
  id: nodeId,
  label,
  min: whole,
  max: whole,
  step: v.exactOptional(v.pipe(whole, v.minValue(1))),
  unit: v.exactOptional(filledText(20)),
  optional
})

/** Zwei Fassungen im Vergleich (Ticket 36, `compare-leaf.ts`). */
const compareLeaf = compareLeafOf(nodeId, label, optional)

const leafSchema = v.variant('kind', [
  choiceLeaf,
  rankingLeaf,
  sliderLeaf,
  compareLeaf,
  // Ticket 45: Textfeld und Mehrfachauswahl (`compose-fields.ts`).
  textLeafSchema,
  manyLeafSchema
])

const stepsNode = v.strictObject({
  kind: v.literal('steps'),
  id: nodeId,
  steps: listOf(
    v.strictObject({ id: nodeId, label, children: listOf(leafSchema, 1, COMPOSE_LIMITS.leaves) }),
    2,
    COMPOSE_LIMITS.steps
  )
})

/** Die Knoten oben im Baum, wie Inhalt und Vertrag des Rahmens sie lesen. */
export const composeNodesSchema = listOf(v.variant('kind', [...leafSchema.options, stepsNode]), 1, COMPOSE_LIMITS.nodes)

export type ComposeLeaf = v.InferOutput<typeof leafSchema>
export type ComposeNode = v.InferOutput<typeof composeNodesSchema>[number]

/** Ein Wert im Entwurf und in der Antwort: Option, Reihenfolge oder Zahl. */
export type ComposeValue = string | number | string[]
export type ComposeValues = Record<string, ComposeValue>

/** Die Werte eines Entwurfs, wie Vertrag und Checkpoint sie lesen; die Fachprüfung kommt mit dem Baum. */
export const composeValuesSchema = v.pipe(
  v.record(nodeId, v.union([v.string(), whole, v.array(localIdSchema)])),
  v.check((values) => Object.keys(values).length <= COMPOSE_LIMITS.leaves)
)

/** Die Blätter in der Reihenfolge des Baums, auch die in Schritten. */
export const leavesOf = (nodes: readonly ComposeNode[]): ComposeLeaf[] =>
  nodes.flatMap((node) => (node.kind === 'steps' ? node.steps.flatMap((step) => step.children) : [node]))

const isPermutation = (order: readonly string[], ids: readonly string[]): boolean =>
  order.length === ids.length && new Set(order).size === order.length && order.every((id) => ids.includes(id))

/** Ob ein Wert zu diesem Blatt passt: eine angebotene Option, eine volle Reihenfolge, eine Zahl auf dem Raster. */
export function valueFits(leaf: ComposeLeaf, value: unknown): boolean {
  if (leaf.kind === 'text' || leaf.kind === 'many') return fieldValueFits(leaf, value)
  if (leaf.kind === 'choice') return leaf.options.some((option) => option.id === value)
  if (leaf.kind === 'compare') return compareFits(leaf, value)
  if (leaf.kind === 'ranking')
    return (
      Array.isArray(value) &&
      value.every((entry) => typeof entry === 'string') &&
      isPermutation(
        value,
        leaf.items.map((entry) => entry.id)
      )
    )
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return false
  return value >= leaf.min && value <= leaf.max && (value - leaf.min) % (leaf.step ?? 1) === 0
}

/** Das Blatt zu einer ID; `undefined` ohne solches Blatt. */
export const leafOf = (nodes: readonly ComposeNode[], id: string): ComposeLeaf | undefined =>
  leavesOf(nodes).find((leaf) => leaf.id === id)

/**
 * Was ein Rückweg mit dieser Antwort falsch macht: der Pfad des ersten fehlenden, unbekannten oder unpassenden
 * Werts relativ zu `base` (Feld der Antwort), sonst `undefined`.
 */
export function answerPathProblem(
  nodes: readonly ComposeNode[],
  payload: Readonly<Record<string, unknown>>,
  base: string
): { path: string; rule: 'required' | 'unknown_field' | 'invalid_value' | 'not_empty' | 'too_few' } | undefined {
  const leaves = leavesOf(nodes)
  const extra = Object.keys(payload).find((key) => !leaves.some((leaf) => leaf.id === key))
  if (extra !== undefined) return { path: `${base}/${extra}`, rule: 'unknown_field' }
  for (const leaf of leaves) {
    if (!Object.hasOwn(payload, leaf.id)) {
      if (!leaf.optional) return { path: `${base}/${leaf.id}`, rule: 'required' }
    } else if (!valueFits(leaf, payload[leaf.id])) return { path: `${base}/${leaf.id}`, rule: 'invalid_value' }
    const blank = blankRuleOf(leaf, payload)
    if (blank) return { path: `${base}/${leaf.id}`, rule: blank }
  }
  return undefined
}

/** Ticket 45: Ein Text- oder Mehrfachfeld darf im Entwurf leer sein, als Pflichtantwort nicht. */
const blankRuleOf = (leaf: ComposeLeaf, payload: Readonly<Record<string, unknown>>) =>
  (leaf.kind === 'text' || leaf.kind === 'many') && Object.hasOwn(payload, leaf.id)
    ? blankFieldRule(leaf, payload[leaf.id])
    : undefined

/**
 * Die Antwort zu einem Entwurf: ein Wert je beantwortetem Blatt in der Reihenfolge des Baums; `undefined`, solange
 * ein Pflichtblatt fehlt oder ein Wert nicht passt. Eine Wiederholung der Prüfung im Rahmen und in der Oberfläche.
 */
export function composePayloadOf(
  nodes: readonly ComposeNode[],
  values: unknown
): Record<string, ComposeValue> | undefined {
  const read = v.safeParse(composeValuesSchema, values)
  if (!read.success) return undefined
  const given = read.output
  const known = leavesOf(nodes).filter((leaf) => Object.hasOwn(given, leaf.id))
  if (known.length !== Object.keys(given).length) return undefined
  const payload = Object.fromEntries(known.map((leaf) => [leaf.id, given[leaf.id] ?? '']))
  return answerPathProblem(nodes, payload, '') ? undefined : payload
}
