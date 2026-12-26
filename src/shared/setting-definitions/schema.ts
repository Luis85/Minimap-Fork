/** Das Schema des Werts aus seiner Definition (app-rahmen/117). Ohne `v.transform`, damit es auch in ein Manifest passt. */
import * as v from 'valibot'
import { isRecord } from '../util/as-object'
import { wholeRecord } from '../util/whole-record'
import type {
  ChoiceSpec,
  GroupSpec,
  ListSpec,
  NumberSpec,
  SettingDefinition,
  SettingSpec,
  SettingValue,
  SliderSpec,
  TextSpec
} from './definition'

type AnySpec = SettingSpec | Extract<SettingDefinition, { kind: 'secret' }>

/** Längster Text ohne eigene Grenze. */
const MAX_LENGTH = { text: 1_000, multiline: 20_000, path: 4_096, secret: 8_192 } as const
/** So viele Einträge hat eine Liste ohne eigene Grenze. */
const MAX_ITEMS = 10_000

const oneLine = v.regex(/^[^\r\n]*$/)

function textSchema({ kind, minLength = 0, maxLength = MAX_LENGTH[kind], pattern = '' }: TextSpec) {
  const text = v.pipe(v.string(), v.minLength(minLength), v.maxLength(maxLength), v.regex(new RegExp(pattern)))
  return kind === 'text' ? v.pipe(text, oneLine) : text
}

function numberSchema({ min = -Infinity, max = Infinity, integer }: NumberSpec | SliderSpec) {
  const number = v.pipe(v.number(), v.finite(), v.minValue(min), v.maxValue(max))
  return integer ? v.pipe(number, v.integer()) : number
}

function choiceSchema({ options, other }: ChoiceSpec) {
  const words = v.picklist(options.map(({ value }) => value))
  return other ? v.union([words, schemaOf(other)]) : words
}

/** Valibot nimmt auch eine Liste als Objekt; ein falsch gespeicherter Wert gälte dann als leer statt als ungültig. */
const record = v.custom<unknown>(isRecord)

/** Unbekannte Felder fallen weg, statt den ganzen Wert ungültig zu machen. */
function groupSchema({ fields }: GroupSpec) {
  const entries = Object.entries(fields).map(([name, field]) => {
    const schema = schemaOf(field)
    return [name, field.optional ? v.optional(schema) : schema]
  })
  return v.pipe(record, v.object(Object.fromEntries(entries) as v.ObjectEntries))
}

const isAscending = (values: unknown[]): boolean =>
  values.every((value, index) => index === 0 || Number(values[index - 1]) < Number(value))

function listSchema({ item, keys, minItems = 0, maxItems = MAX_ITEMS, ascending }: ListSpec) {
  if (keys) {
    const name = textSchema({ kind: 'text', minLength: 1, ...keys })
    // `v.record` ließe `constructor` und zwei weitere Namen still fallen, auch wenn der Eintrag etwas verbietet.
    return v.pipe(record, wholeRecord(name, schemaOf(item)), v.minEntries(minItems), v.maxEntries(maxItems))
  }
  const list = v.pipe(v.array(schemaOf(item)), v.minLength(minItems), v.maxLength(maxItems))
  return ascending ? v.pipe(list, v.check(isAscending)) : list
}

const pathSchema = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_LENGTH.path), oneLine)

function plainSchema(spec: AnySpec): v.GenericSchema {
  switch (spec.kind) {
    case 'toggle':
      return v.boolean()
    case 'text':
    case 'multiline':
      return textSchema(spec)
    case 'number':
    case 'slider':
      return numberSchema(spec)
    case 'choice':
      return choiceSchema(spec)
    case 'file':
    case 'folder':
      return pathSchema
    case 'color':
      return v.pipe(v.string(), v.regex(/^#[0-9a-fA-F]{6}$/))
    case 'group':
    case 'page':
      return groupSchema(spec)
    case 'list':
      return listSchema(spec)
    case 'secret':
      return v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_LENGTH.secret))
  }
}

function schemaOf(spec: AnySpec): v.GenericSchema {
  const schema = plainSchema(spec)
  return 'nullable' in spec && spec.nullable ? v.nullable(schema) : schema
}

/** Das Schema des Werts, ohne Rückfall auf die Vorgabe: Es prüft Schreiben und Lesen gleich. */
export const settingSchema = <const S extends AnySpec>(spec: S): v.GenericSchema<unknown, SettingValue<S>> =>
  schemaOf(spec) as v.GenericSchema<unknown, SettingValue<S>>
