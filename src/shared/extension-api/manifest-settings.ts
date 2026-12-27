/**
 * Die Einstellungen im Manifest einer Erweiterung (erweiterungen/52, E10, E134): Definitionen der Einstellungsschicht
 * (`../setting-definitions/definition.ts`) als fremde Daten. Der Typ dort gilt hier nicht von selbst, darum prüft das
 * Schema jedes Merkmal in jeder Tiefe: ein unbekanntes Feld, Rechte an einem Feld einer Gruppe oder ein Wert, der nicht
 * zur eigenen Art passt, macht das Manifest ungültig (`settingIssues`, je Befund ein Pfad).
 *
 * Die ältere Form (`type`: `boolean`, `number`, `string`, `choice`, Q18) gilt weiter; `settingDefinition` macht daraus
 * eine Definition. Was danach mit Einstellungen arbeitet, kennt nur Definitionen.
 *
 * Enger als im Kern: `pattern` gibt es nicht, weder am Text noch an den Namen einer Liste. Der Ausdruck liefe im
 * Hauptprozess, schon vor der Vertrauensfrage, und ein langsamer hielte die App an.
 */
import * as v from 'valibot'
import type { SettingDefinition, SettingSpec } from '../setting-definitions/definition'
import { settingKeyParts, type DefinitionKey } from '../setting-definitions/key'
import { acceptedValue, readSetting, type StoredSetting } from '../setting-definitions/read'
import type { SecretReading } from '../setting-definitions/secret'
import { isRecord } from '../util/as-object'
import { wholeRecord } from '../util/whole-record'

/** Schlüssel einer Einstellung oder eines Textes: wie Bezeichner, mit `-` und `.`. */
export const manifestKey = v.pipe(v.string(), v.regex(/^[A-Za-z][\w.-]{0,63}$/))

const word = v.pipe(v.string(), v.nonEmpty(), v.maxLength(64))
/**
 * Merkmale, die nur eine Definition hat und die einen Wert schützen. Fielen sie still weg, läge er im Projektordner oder
 * ließe sich vom Haupt-Teil setzen, obwohl das Manifest das Gegenteil sagt.
 */
const onlyDefined = v.optional(v.never())
const common = {
  title: manifestKey,
  scope: v.optional(v.picklist(['app', 'folder']), 'app'),
  ...{ kind: onlyDefined, local: onlyDefined, rights: onlyDefined, strictest: onlyDefined }
}

/** Die ältere Form einer Einstellung (Q18): Art, Vorgabe und Grenzen; andere unbekannte Felder fallen weg wie bisher. */
const olderSpec = v.variant('type', [
  v.object({ type: v.literal('boolean'), default: v.boolean(), ...common }),
  v.object({
    type: v.literal('number'),
    default: v.number(),
    min: v.optional(v.number()),
    max: v.optional(v.number()),
    ...common
  }),
  v.object({
    type: v.literal('string'),
    default: v.pipe(v.string(), v.maxLength(1000)),
    maxLength: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1000))),
    ...common
  }),
  v.object({
    type: v.literal('choice'),
    default: v.string(),
    options: v.pipe(v.array(word), v.minLength(1), v.maxLength(50)),
    ...common
  })
])

/** Art und Grenzen der älteren Form; ein Text durfte immer Zeilenumbrüche haben, darum `multiline`. */
function olderKind(spec: v.InferOutput<typeof olderSpec>) {
  switch (spec.type) {
    case 'boolean':
      return { kind: 'toggle' }
    case 'number':
      return {
        kind: 'number',
        ...(spec.min !== undefined && { min: spec.min }),
        ...(spec.max !== undefined && { max: spec.max })
      }
    case 'string':
      return { kind: 'multiline', maxLength: spec.maxLength ?? 1000 }
    case 'choice':
      return { kind: 'choice', options: spec.options.map((value) => ({ value })) }
  }
}

const olderDefinition = v.pipe(
  olderSpec,
  v.transform((spec) => {
    const { title, scope, default: preset } = spec
    return { ...olderKind(spec), title, scope, default: preset } as SettingDefinition
  })
)

/** So tief stehen Gruppen, Listen und Auswahlen höchstens ineinander: Ein tieferes Manifest sprengte den Stapel. */
const DEPTH = 4

const count = (max: number) => v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(max)))
const flag = v.optional(v.literal(true))
const lengths = { minLength: count(20_000), maxLength: count(20_000) }

type OfKind<K, S = SettingSpec> = S extends { kind: infer Own } ? (K extends Own ? S : never) : never
/** Je Art jedes ihrer Merkmale außer `pattern`; fehlt eines, übersetzt die Tabelle nicht. */
type Kinds = {
  [K in SettingSpec['kind']]: Record<Exclude<keyof OfKind<K>, 'kind' | 'nullable' | 'pattern'>, v.GenericSchema>
}

/** Ein Schema je Art mit den Merkmalen, die sie an dieser Stelle hat, und `extra`. */
const byKind = (kinds: Kinds, extra: v.ObjectEntries) =>
  Object.entries(kinds).map(([kind, own]) =>
    v.strictObject({ kind: v.literal(kind), nullable: flag, ...(own as v.ObjectEntries), ...extra })
  )

const NOTHING = v.never()

/** Die Arten mit dem, was in ihnen stecken darf; `depth` 0 lässt nichts mehr darin zu. */
function kindsAt(depth: number): Kinds {
  const inner = depth > 0 ? kindsAt(depth - 1) : undefined
  const item = inner ? v.variant('kind', byKind(inner, {})) : NOTHING
  const field = inner ? v.variant('kind', byKind(inner, { title: manifestKey, optional: flag })) : NOTHING
  const fields = v.pipe(wholeRecord(manifestKey, field), v.minEntries(1), v.maxEntries(50))
  const option = v.strictObject({ value: word, title: v.optional(manifestKey) })
  return {
    toggle: {},
    text: lengths,
    multiline: lengths,
    number: { min: v.optional(v.number()), max: v.optional(v.number()), integer: flag },
    slider: {
      min: v.number(),
      max: v.number(),
      step: v.optional(v.pipe(v.number(), v.gtValue(0))),
      integer: flag
    },
    choice: { options: v.pipe(v.array(option), v.minLength(1), v.maxLength(50)), other: v.optional(item) },
    file: {},
    folder: {},
    color: {},
    group: { fields },
    page: { fields },
    list: {
      item,
      keys: v.optional(v.strictObject({ maxLength: count(1000) })),
      minItems: count(10_000),
      maxItems: count(10_000),
      ascending: flag
    }
  }
}

const condition = v.optional(
  v.strictObject({
    when: v.strictObject({
      key: v.pipe(v.string(), v.maxLength(200)),
      equals: v.nullable(v.union([v.string(), v.number(), v.boolean()]))
    })
  })
)

const described = {
  title: manifestKey,
  keywords: v.optional(manifestKey),
  description: v.optional(manifestKey),
  visible: condition,
  locked: condition,
  scope: v.picklist(['app', 'folder']),
  local: flag
}

const definition = v.variant('kind', [
  ...byKind(kindsAt(DEPTH), {
    ...described,
    default: v.unknown(),
    rights: flag,
    strictest: v.optional(v.unknown())
  }),
  v.strictObject({ kind: v.literal('secret'), ...described })
])

/** Eine Einstellung des Manifests, in der älteren Form oder als Definition; heraus kommt immer die Definition. */
export const settingDefinition = v.lazy((input) =>
  isRecord(input) && 'type' in input ? olderDefinition : definition
) as v.GenericSchema<unknown, SettingDefinition>

type Texts = (readonly [path: string, key: string])[]

/** Die Texte in Feldern, Einträgen und Auswahlen. */
function innerTexts(spec: SettingSpec, at: string): Texts {
  if (spec.kind === 'list') return innerTexts(spec.item, `${at}.item`)
  if (spec.kind === 'group' || spec.kind === 'page')
    return Object.entries(spec.fields).flatMap(([name, field]): Texts => {
      const inner = `${at}.fields.${name}`
      return [[`${inner}.title`, field.title], ...innerTexts(field, inner)]
    })
  if (spec.kind !== 'choice') return []
  const options = spec.options.flatMap(({ title }, index): Texts =>
    title === undefined ? [] : [[`${at}.options.${index}.title`, title]]
  )
  return [...options, ...(spec.other ? innerTexts(spec.other, `${at}.other`) : [])]
}

/** Jeder Text der Einstellungen mit seiner Stelle; alle stehen im eigenen Katalog der Erweiterung. */
export function settingTexts(settings: Readonly<Record<string, SettingDefinition>>): Texts {
  return Object.entries(settings).flatMap(([name, one]) => {
    const at = `settings.${name}`
    const own = (['title', 'keywords', 'description'] as const).flatMap((field): Texts => {
      const key = one[field]
      return key === undefined ? [] : [[`${at}.${field}`, key]]
    })
    return one.kind === 'secret' ? own : [...own, ...innerTexts(one, at)]
  })
}

/** Was in den Projektordner gehörte, obwohl es dort nie liegen darf: Rechte und Geheimnisse sind je Ordner immer lokal. */
function placeIssues({ scope, local, rights, kind }: SettingDefinition): string[] {
  if (scope === 'app') return local ? ['local'] : []
  return (rights || kind === 'secret') && !local ? ['local'] : []
}

/** Vorgabe und strengster Wert passen zur eigenen Art, und den strengsten gibt es genau mit dem Merkmal. */
function valueIssues(one: SettingDefinition): string[] {
  if (one.kind === 'secret') return []
  return [
    ...(acceptedValue(one, one.default) ? [] : ['default']),
    ...((one.rights ? acceptedValue(one, one.strictest) : one.strictest === undefined) ? [] : ['strictest'])
  ]
}

/** Eine Bedingung fragt nur nach einer eigenen Einstellung, nie nach einem Geheimnis oder der eines anderen Besitzers. */
function conditionIssues(id: string, settings: Readonly<Record<string, SettingDefinition>>, one: SettingDefinition) {
  return (['visible', 'locked'] as const).flatMap((name) => {
    const key = one[name]?.when.key
    if (key === undefined) return []
    const asked = key.startsWith(`${id}.`) ? key.slice(id.length + 1) : undefined
    const isOwn = asked !== undefined && Object.hasOwn(settings, asked) && settings[asked]?.kind !== 'secret'
    return isOwn ? [] : [`${name}.when.key`]
  })
}

/** Was das Schema allein nicht sagt, als Pfade: Ablage, Vorgabe, strengster Wert und Bedingungen. */
export function settingIssues(id: string, settings: Readonly<Record<string, SettingDefinition>>): string[] {
  return Object.entries(settings).flatMap(([name, one]) =>
    [...placeIssues(one), ...valueIssues(one), ...conditionIssues(id, settings, one)].map(
      (issue) => `settings.${name}.${issue}`
    )
  )
}

/** Der volle Schlüssel in der Schicht: der Namensraum der Erweiterung und der Name aus ihrem Manifest. */
export const ownSettingKey = (id: string, name: string): DefinitionKey => `${id}.${name}`

/** Warum die Erweiterung `id` den Namen nicht hat: Er gehört in den Namensraum eines anderen, oder es gibt ihn nicht. */
export function missingSetting(id: string, name: string): 'not-allowed' | 'unknown-key' {
  const owner = settingKeyParts(name)?.owner
  return owner !== undefined && owner !== id ? 'not-allowed' : 'unknown-key'
}

const unsetSecret: SecretReading = { secret: 'unset' }
const secretState = v.object({ secret: v.picklist(['set', 'unset']), invalid: v.optional(v.literal(true)) })

/**
 * Was gilt, wenn der Kern `raw` antwortete: der geprüfte Wert, sonst die Vorgabe. Schickte er nichts, etwa weil kein
 * Fenster den Ordner zeigt, gilt mit Rechten der strengste Wert: Ob der Nutzer etwas abschaltete, ist dann unbekannt.
 */
export function shownSetting(one: SettingDefinition, raw: unknown): unknown {
  if (one.kind === 'secret') return v.is(secretState, raw) ? raw : unsetSecret
  const absent: StoredSetting = one.rights ? 'unreadable' : 'missing'
  return readSetting(one, raw === undefined ? absent : { value: raw }).value
}

/** Ob `set` den Wert annimmt; `null` entfernt ein Geheimnis. */
export const acceptsSetting = (one: SettingDefinition, value: unknown): boolean =>
  (one.kind === 'secret' && value === null) || acceptedValue(one, value) !== undefined
