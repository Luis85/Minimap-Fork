/** Das abgerufene Backlog eines Ordners, wie es die Seite „Azure DevOps“ zeigt (azure-devops/03). */
import * as v from 'valibot'
import { azureReasons } from './reasons'

/**
 * Warum ein Abruf endete, ohne fertig zu werden: die Gründe des Dienstes und die eigenen. `changed`: Der Ordner ist nicht
 * mehr mit diesem Projekt verbunden. `fetching`: Für den Ordner läuft schon ein Abruf. `not-written`: Der Ordner des
 * Backlogs ließ sich nicht anlegen.
 */
export const fetchReasons = [...azureReasons, 'changed', 'fetching', 'not-written'] as const
export type FetchReason = (typeof fetchReasons)[number]

/**
 * Warum der Abruf eine Datei stehen ließ. `edited`: von Hand geändert. `foreign`: nicht zuzuordnen. `changed`: zwischen
 * Lesen und Schreiben geändert. `not-written`: Schreiben ging nicht.
 */
const keptReasons = ['edited', 'foreign', 'changed', 'not-written'] as const

const count = v.pipe(v.number(), v.integer(), v.minValue(0))

/** `total` fehlt, bis die Nummern gelesen sind. */
const fetchProgressSchema = v.object({ done: count, total: v.optional(count) })
export type FetchProgress = v.InferOutput<typeof fetchProgressSchema>

export const fetchResultSchema = v.object({
  /** Nicht jedes offene Work Item liegt mit seinem neuen Stand vor; von Hand geänderte Dateien allein zählen nicht. */
  incomplete: v.boolean(),
  /** Die Dateien, die der Abruf nicht angefasst hat, nach Nummer. */
  kept: v.array(v.object({ file: v.string(), why: v.picklist(keptReasons) }))
})
export type FetchResult = v.InferOutput<typeof fetchResultSchema>
export type KeptFile = FetchResult['kept'][number]

export const backlogStateSchema = v.object({
  /** Der letzte Abruf auf diesem Rechner, der bis zum Ende lief (Millisekunden seit 1970). */
  fetched: v.optional(v.object({ at: v.number(), incomplete: v.boolean() })),
  /** Dateien der Verbindung im Ordner, und wie viele davon von Hand geändert sind. */
  items: count,
  edited: count,
  running: v.optional(fetchProgressSchema)
})
export type BacklogState = v.InferOutput<typeof backlogStateSchema>
