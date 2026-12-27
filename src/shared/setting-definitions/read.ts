/** Welcher Wert gilt, wenn man eine Definition und das Gespeicherte kennt (app-rahmen/118, A28, E133). */
import * as v from 'valibot'
import { sameJson } from '../interactions/canonical-json'
import { isRecord } from '../util/as-object'
import type { SettingDefinition, SettingSpec } from './definition'
import { settingSchema } from './schema'

/**
 * Das Gespeicherte zu einem Schlüssel: der rohe Wert, `missing` ohne Eintrag oder `unreadable`, wenn sich nicht sagen
 * lässt, was der Nutzer gewählt hatte (Datei kaputt, neuer oder nicht lesbar).
 */
export type StoredSetting = { readonly value: unknown } | 'missing' | 'unreadable'

/**
 * Der geltende Wert und woher er kommt. `strictest` heißt: Das Gespeicherte ließ sich nicht lesen, und die Einstellung
 * trägt Rechte. `invalid` sagt dasselbe für jede Einstellung, auch wenn darum die Vorgabe gilt.
 */
export interface SettingReading<V = unknown> {
  readonly value: V
  readonly source: 'stored' | 'default' | 'strictest'
  readonly invalid?: true
}

/**
 * Aus Listen die gültigen Einträge, damit ein einzelner fremder Eintrag nicht die ganze Einstellung kostet; wie
 * `readSettings` in `../settings.ts`. Anderes bleibt, wie es ist.
 */
function salvaged(spec: SettingSpec, raw: unknown): unknown {
  if (spec.kind !== 'list') return raw
  const { item, keys } = spec
  const schema = settingSchema(item)
  if (!keys) return Array.isArray(raw) ? raw.map((one) => salvaged(item, one)).filter((one) => v.is(schema, one)) : raw
  if (!isRecord(raw)) return raw
  const oneEntry = settingSchema({ ...spec, minItems: 0 })
  const entries = Object.entries(raw).map(([name, one]) => [name, salvaged(item, one)] as const)
  return Object.fromEntries(entries.filter((entry) => v.is(oneEntry, Object.fromEntries([entry]))))
}

function fallback({ rights, strictest, default: preset }: Exclude<SettingDefinition, { kind: 'secret' }>) {
  return rights ? { value: strictest, source: 'strictest' as const } : { value: preset, source: 'default' as const }
}

/**
 * Der Wert, wie ihn die Definition annimmt, beim Schreiben und beim Lesen; sonst `undefined`. Ein unbekanntes Feld einer
 * Gruppe fällt weg. Trägt die Einstellung Rechte, macht es den ganzen Wert ungültig: Es könnte gerade etwas verbieten.
 */
export function acceptedValue(definition: SettingDefinition, raw: unknown): { readonly value: unknown } | undefined {
  const read = v.safeParse(settingSchema(definition), raw)
  if (!read.success || (definition.rights && !sameJson(read.output, raw))) return undefined
  return { value: read.output }
}

/**
 * Der geltende Wert. Bei einer Einstellung, die Rechte trägt, rettet nichts einzelne Einträge: Ein verworfener Eintrag
 * könnte gerade der sein, der etwas verbot.
 */
export function readSetting(
  definition: Exclude<SettingDefinition, { kind: 'secret' }>,
  stored: StoredSetting
): SettingReading {
  if (stored === 'missing') return { value: definition.default, source: 'default' }
  if (stored === 'unreadable') return { ...fallback(definition), invalid: true }
  const raw = definition.rights ? stored.value : salvaged(definition, stored.value)
  const accepted = acceptedValue(definition, raw)
  return accepted ? { ...accepted, source: 'stored' } : { ...fallback(definition), invalid: true }
}
