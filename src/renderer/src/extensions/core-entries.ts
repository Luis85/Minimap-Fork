/**
 * Die Einträge der Kern-Erweiterungen für die Liste der Erweiterungen (erweiterungen/07, Q11, Q18, Q22): aus ihren
 * Daten (Name, Einstellungen mit Schema und Beschriftung), ihrem Zustand nach dem Schalter (`switchedOrder`) und den
 * gespeicherten Werten. Code der Erweiterung läuft dafür nicht (Q17). Eine Einstellung, deren Schema keine Auswahl,
 * Zahl, kein Text und kein Häkchen ist, steht nicht in der Liste.
 */
import * as v from 'valibot'
import { nameIn, type CatalogPart, type Plugin, type SettingLabel } from '../../../shared/plugins/define'
import type { PluginState } from '../../../shared/plugins/order'
import {
  localized,
  type ExtensionEntry,
  type ExtensionState,
  type Localized,
  type SettingField
} from './extension-view'

type Language = 'de' | 'en'

/** Was eine Beschriftung je Sprache liefert; ohne Text in beiden Sprachen `undefined`. */
function inBoth(plugin: Plugin, read: (m: CatalogPart) => string | undefined): Localized | undefined {
  const en = read(plugin.messages.en)
  if (en === undefined) return undefined
  const de = read(plugin.messages.de)
  return de === undefined ? { en } : { de, en }
}

const nameOf = (plugin: Plugin): Localized => inBoth(plugin, (m) => plugin.title?.(m)) ?? { en: plugin.id }

/** Die Teile eines Schemas, die die Liste liest: Art, Hülle von `v.optional`, Auswahl und Grenzen aus der Pipe. */
interface Shape {
  type: string
  wrapped?: Shape
  options?: readonly unknown[]
  pipe?: readonly { type: string; requirement?: unknown }[]
}

/** Die innere Art und alle Prüfungen der Hüllen. */
function shapeOf(schema: v.GenericSchema): { type: string; options: readonly unknown[]; checks: Shape['pipe'] } {
  let shape = schema as unknown as Shape
  const checks = [...(shape.pipe ?? [])]
  while (shape.wrapped) {
    shape = shape.wrapped
    checks.push(...(shape.pipe ?? []))
  }
  return { type: shape.type, options: shape.options ?? [], checks }
}

const limit = (checks: Shape['pipe'], type: string): number | undefined => {
  const found = checks?.find((check) => check.type === type)?.requirement
  return typeof found === 'number' ? found : undefined
}

function fieldOf(plugin: Plugin, key: string, schema: v.GenericSchema, stored: unknown): SettingField | undefined {
  const label = (m: CatalogPart): SettingLabel | undefined => plugin.settingLabels?.(m)[key]
  const title = inBoth(plugin, (m) => {
    const one = label(m)
    return typeof one === 'string' ? one : one?.title
  }) ?? { en: key }
  const value: unknown = stored ?? v.getDefault(schema as v.OptionalSchema<v.GenericSchema, unknown>)
  const { type, options, checks } = shapeOf(schema)
  if (type === 'boolean' && typeof value === 'boolean') return { key, label: title, kind: 'boolean', value }
  if (type === 'string' && typeof value === 'string') return { key, label: title, kind: 'text', value }
  if (type === 'number' && typeof value === 'number') {
    const [min, max] = [limit(checks, 'min_value'), limit(checks, 'max_value')]
    return {
      key,
      label: title,
      kind: 'number',
      value,
      ...(min !== undefined && { min }),
      ...(max !== undefined && { max })
    }
  }
  if (type === 'picklist' && typeof value === 'string') {
    const choices = options.filter((option): option is string => typeof option === 'string')
    const optionLabel = (option: string): Localized =>
      inBoth(plugin, (m) => {
        const one = label(m)
        return typeof one === 'object' ? one.options[option] : undefined
      }) ?? { en: option }
    return {
      key,
      label: title,
      kind: 'choice',
      value,
      options: choices.map((option) => ({ value: option, label: optionLabel(option) }))
    }
  }
  return undefined
}

function stateOf(state: PluginState | undefined, name: (id: string) => string): ExtensionState {
  switch (state?.state) {
    case 'ready':
      return { kind: 'on' }
    case 'needs':
      return { kind: 'needs', dependency: name(state.missing[0] ?? '') }
    // Ein Kreis scheitert bei Kern-Erweiterungen schon beim Übersetzen; hier nennt er den nächsten im Kreis.
    case 'cycle':
      return { kind: 'needs', dependency: name(state.cycle[1] ?? '') }
    case 'off':
    case undefined:
      return { kind: 'off' }
  }
}

export function coreEntries(
  list: readonly Plugin[],
  states: ReadonlyMap<string, PluginState>,
  values: Readonly<Record<string, unknown>>,
  language: Language
): ExtensionEntry[] {
  const name = (id: string): string => {
    const plugin = list.find((one) => one.id === id)
    return plugin ? localized(nameOf(plugin), language).text : id
  }
  return list.map((plugin) => {
    const settings = Object.entries(plugin.settings).flatMap(([key, schema]) => {
      const field = fieldOf(plugin, key, schema, values[nameIn(plugin, key)])
      return field ? [field] : []
    })
    return {
      id: plugin.id,
      name: nameOf(plugin),
      origin: 'core',
      state: stateOf(states.get(plugin.id), name),
      parts: 'main',
      ...(settings.length > 0 && { settings })
    }
  })
}
