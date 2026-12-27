/**
 * Merkmale einer Definition, die ihre Art an dieser Stelle nicht kennt (app-rahmen/117), auch in Feldern, Einträgen und
 * Auswahlen. Der Typ lehnt sie in `defineSettings` ab; diese Prüfung gilt auch für Daten, die an ihm vorbeikommen.
 */
import { isRecord } from '@src/shared/util/as-object'
import type { SettingDefinition, SettingSpec } from '@src/shared/setting-definitions/definition'

type OfKind<K, S = SettingSpec> = S extends { kind: infer Own } ? (K extends Own ? S : never) : never

/** Je Art alle ihre Merkmale; fehlt eines oder ist eines zu viel, übersetzt die Tabelle nicht. */
const OWN: { [K in SettingSpec['kind']]: Record<Exclude<keyof OfKind<K>, 'kind' | 'nullable'>, true> } = {
  toggle: {},
  text: { minLength: true, maxLength: true, pattern: true },
  multiline: { minLength: true, maxLength: true, pattern: true },
  number: { min: true, max: true, integer: true },
  slider: { min: true, max: true, step: true, integer: true },
  choice: { options: true, other: true },
  file: {},
  folder: {},
  color: {},
  group: { fields: true },
  page: { fields: true },
  list: { item: true, keys: true, minItems: true, maxItems: true, ascending: true }
}

const beyond = (part: unknown, known: readonly string[], at: string): string[] =>
  Object.keys(isRecord(part) ? part : {})
    .filter((name) => !known.includes(name))
    .map((name) => `${at}${name}`)

/** Die fremden Merkmale von Art und Grenzen; `extra` nennt, was die Stelle selbst noch erlaubt. */
function strayInSpec(spec: SettingSpec, extra: readonly string[], at: string): string[] {
  const stray = beyond(spec, ['kind', 'nullable', ...Object.keys(OWN[spec.kind]), ...extra], at)
  if (spec.kind === 'choice') {
    const options = spec.options.flatMap((option, index) =>
      beyond(option, ['value', 'title'], `${at}options.${index}.`)
    )
    return [...stray, ...options, ...(spec.other ? strayInSpec(spec.other, [], `${at}other.`) : [])]
  }
  if (spec.kind === 'list') {
    const keys = beyond(spec.keys, ['maxLength', 'pattern'], `${at}keys.`)
    return [...stray, ...keys, ...strayInSpec(spec.item, [], `${at}item.`)]
  }
  if (spec.kind !== 'group' && spec.kind !== 'page') return stray
  const fields = Object.entries(spec.fields)
  return [...stray, ...fields.flatMap(([name, one]) => strayInSpec(one, ['title', 'optional'], `${at}fields.${name}.`))]
}

const DESCRIBED = ['title', 'keywords', 'description', 'visible', 'locked', 'scope']

/** Der Weg zu jedem fremden Merkmal, etwa `fields.on.rights`. */
export function strayFields(definition: SettingDefinition): string[] {
  const conditions = (['visible', 'locked'] as const).flatMap((name) => [
    ...beyond(definition[name], ['when'], `${name}.`),
    ...beyond(definition[name]?.when, ['key', 'equals'], `${name}.when.`)
  ])
  const placed = [...DESCRIBED, ...(definition.scope === 'folder' ? ['local'] : [])]
  if (definition.kind === 'secret') return [...beyond(definition, ['kind', ...placed], ''), ...conditions]
  const rights = definition.rights ? ['rights', 'strictest'] : []
  return [...strayInSpec(definition, [...placed, 'default', ...rights], ''), ...conditions]
}
