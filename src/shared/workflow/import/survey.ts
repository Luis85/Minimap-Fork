/**
 * Was die Quelle eines Imports enthält, bevor der Nutzer zuordnet
 * (Spec anforderungen-importieren, Entscheidungen 3 und 4): je Typwert die
 * Anzahl und je Typ die Status mit Anzahl. Die Status hängen am Typ, damit der
 * Dialog nach jeder Änderung der Typ-Zuordnung die Status der Tickets neu
 * zählen kann (`ticketStatusCounts`), ohne die Quelle erneut zu lesen.
 */
import * as v from 'valibot'
import { compareText } from '../../util/compare'
import type { TriageStatus } from '../model'
import {
  defaultImportFields,
  defaultImportStatus,
  defaultTypeTarget,
  importFieldsSchema,
  typeTarget,
  type ImportFields,
  type ImportMapping,
  type ImportTypeTarget
} from './mapping'
import { fieldValue, readImportEntries, type ImportEntry, type ImportSourceFile } from './source'

/** Ein Wert mit seiner Anzahl; ein leerer Status ist `''`. */
interface ImportCount {
  value: string
  count: number
}

interface ImportTypeCount extends ImportCount {
  /** Die Status der Dateien dieses Typs. */
  statuses: ImportCount[]
}

export interface ImportSurvey {
  /** Die Felder, nach denen gezählt wurde. */
  fields: ImportFields
  /** Alle Dateien. */
  files: number
  /** Dateien ohne Typ (ohne Feld, leer oder ungültige Frontmatter). */
  withoutType: number
  /** Je Typwert, häufigster zuerst. */
  types: ImportTypeCount[]
}

/** Häufigste zuerst, bei gleicher Zahl nach dem Wert. */
const byCount = (a: ImportCount, b: ImportCount): number => b.count - a.count || compareText(a.value, b.value)

function counted(values: Iterable<string>): ImportCount[] {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].map(([value, count]) => ({ value, count })).sort(byCount)
}

/** Zählt Typen und Status in schon gelesenen Dateien (`importSession`). Ungültige Feldnamen fallen auf die Vorgabe zurück, gültige ohne Leerraum außen. */
export function surveyEntries(
  entries: readonly ImportEntry[],
  wanted: ImportFields = defaultImportFields
): ImportSurvey {
  const checked = v.safeParse(importFieldsSchema, wanted)
  const fields = checked.success ? checked.output : defaultImportFields
  const byType = new Map<string, string[]>()
  let withoutType = 0
  for (const entry of entries) {
    const type = fieldValue(entry, fields.type)
    if (!type) {
      withoutType++
      continue
    }
    const statuses = byType.get(type) ?? []
    statuses.push(fieldValue(entry, fields.status))
    byType.set(type, statuses)
  }
  const types = [...byType]
    .map(([value, statuses]) => ({ value, count: statuses.length, statuses: counted(statuses) }))
    .sort(byCount)
  return { fields, files: entries.length, withoutType, types }
}

/** Je gefundenem Typ und Status die Anzahl. `fields` bestimmt Typ- und Statusfeld. */
export function surveyImport(
  files: readonly ImportSourceFile[],
  fields: ImportFields = defaultImportFields
): ImportSurvey {
  return surveyEntries(readImportEntries(files), fields)
}

/** Die Status der Dateien, deren Typ nach `mapping` auf Ticket fällt, mit Anzahl. */
export function ticketStatusCounts(survey: ImportSurvey, mapping: ImportMapping): ImportCount[] {
  const counts = new Map<string, number>()
  for (const type of survey.types) {
    if (typeTarget(mapping, type.value).level !== 'ticket') continue
    for (const { value, count } of type.statuses) counts.set(value, (counts.get(value) ?? 0) + count)
  }
  return [...counts].map(([value, count]) => ({ value, count })).sort(byCount)
}

/**
 * Die Vorbelegung (Entscheidungen 3 und 4) für alle gefundenen Typen und
 * Status, auch die der Features: Ein Feature, dessen Status auf `wontfix`
 * fällt, wird `sunset`.
 */
export function defaultImportMapping(survey: ImportSurvey): ImportMapping {
  const types = survey.types.map(({ value }): [string, ImportTypeTarget] => [value, defaultTypeTarget(value)])
  const statuses = new Set(survey.types.flatMap((type) => type.statuses.map(({ value }) => value)))
  return {
    fields: survey.fields,
    types: Object.fromEntries(types),
    statuses: Object.fromEntries(
      [...statuses].map((value): [string, TriageStatus] => [value, defaultImportStatus(value)])
    )
  }
}
