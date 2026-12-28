/**
 * Die Flags eines CLI-Befehls aus dem JSON-Schema der Eingabe (agenten-zugriff/16), für `./cli-face.ts`: Name, Art und
 * erlaubte Werte je Feld, nach einer Regel für alle Operationen.
 */
import { toJsonSchema } from '@valibot/to-json-schema'
import { isRecord } from '../util/as-object'
import type { AgentOperation } from './define-operation'

/** Wie ein Flag seinen Wert liest. */
export type CliFlagKind = 'string' | 'number' | 'integer' | 'boolean' | 'json'

export interface CliFlag {
  /** Der Name ohne `--`, in Kebab-Schreibweise. */
  readonly name: string
  /** Das Feld der Eingabe. */
  readonly key: string
  readonly kind: CliFlagKind
  readonly required: boolean
  /** Die erlaubten Werte, wenn das Schema sie nennt. */
  readonly choices?: readonly string[]
  /** Das Feld nimmt Text oder `null`: Das Flag liest nur Text, `null` steht in der Eingabe als JSON. */
  readonly nullable?: true
}

/** `windowId` → `window-id`. */
export const kebabOf = (key: string): string => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

const KINDS: readonly CliFlagKind[] = ['string', 'number', 'integer', 'boolean']

/** Die Möglichkeiten eines Felds; `anyOf` in `anyOf` zählt wie eine Liste. */
const optionsOf = (schema: unknown): unknown[] =>
  isRecord(schema) && Array.isArray(schema['anyOf']) ? schema['anyOf'].flatMap(optionsOf) : [schema]

/** Die Werte, die eine Möglichkeit wörtlich nennt. */
function choicesOf(schema: unknown): string[] | undefined {
  if (!isRecord(schema)) return undefined
  if (Array.isArray(schema['enum'])) return schema['enum'].map(String)
  return typeof schema['const'] === 'string' ? [schema['const']] : undefined
}

/** Die Möglichkeiten für Text in einem Feld, das genau Text oder `null` nimmt; für jedes andere `undefined`. */
function textBesideNull(property: unknown): unknown[] | undefined {
  const options = optionsOf(property)
  const texts = options.filter((option) => !(isRecord(option) && option['type'] === 'null'))
  const isText = (option: unknown) =>
    isRecord(option) && (option['type'] === 'string' || typeof option['const'] === 'string')
  return texts.length > 0 && texts.length < options.length && texts.every(isText) ? texts : undefined
}

function flagOf(key: string, schema: unknown, required: boolean): CliFlag {
  const name = kebabOf(key)
  const texts = textBesideNull(schema)
  if (texts) {
    const named = texts.map(choicesOf)
    const choices = named.every((some) => some !== undefined) ? [...new Set(named.flat())] : undefined
    return { name, key, kind: 'string', required, nullable: true, ...(choices && { choices }) }
  }
  const type = isRecord(schema) ? schema['type'] : undefined
  const kind = KINDS.find((known) => known === type) ?? 'json'
  const choices = isRecord(schema) && Array.isArray(schema['enum']) ? schema['enum'].map(String) : undefined
  return { name, key, kind, required, ...(choices && { choices }) }
}

/** Die Felder eines JSON-Schemas mit Name, Schema und ob sie Pflicht sind. */
export function fieldsOf(schema: unknown): { key: string; property: unknown; required: boolean }[] {
  if (!isRecord(schema) || !isRecord(schema['properties'])) return []
  const required = new Set<unknown>(Array.isArray(schema['required']) ? schema['required'] : [])
  return Object.entries(schema['properties']).map(([key, property]) => ({ key, property, required: required.has(key) }))
}

export const inputFieldsOf = (operation: AgentOperation) =>
  fieldsOf(toJsonSchema(operation.input, { errorMode: 'ignore' }))

/** Die Flags einer Operation aus ihrem Eingabeschema. */
export const flagsOf = (operation: AgentOperation): CliFlag[] =>
  inputFieldsOf(operation).map(({ key, property, required }) => flagOf(key, property, required))
