/**
 * Der Stand der Läufe und der Auslöser einer Umgebung, wie ihn die Ströme `workflows.watch-runs` und
 * `workflows.watch-triggers` schicken (workflow-board/88). Lässt sich etwas nicht lesen, sagt es `problem`, und die Listen
 * sind leer. Rein.
 */
import * as v from 'valibot'
import { activation, grantsUnreadable, monitoredRun, type MonitoredRun } from '../contract/workflow-runs'
import { listChange } from '../util/list-change'
import { backgroundStatus } from '../workflow/repeat-check'

/** Warum die Läufe oder Auslöser gerade nicht lesbar sind. */
export const VIEW_PROBLEMS = ['unavailable', 'corrupt', 'sensitive'] as const
const problem = v.optional(v.picklist(VIEW_PROBLEMS))
/** Prüfläufe im Hintergrund, die noch auf ihren Start warten oder nicht starten durften. */
const background = v.array(backgroundStatus)

export const runsViewSchema = v.object({ runs: v.array(monitoredRun), background, problem })
export const runsViewChangeSchema = v.object({
  runs: v.object({ changed: v.array(monitoredRun), order: v.optional(v.array(v.string())) }),
  background,
  problem
})
export const triggersViewSchema = v.object({
  /** Wer an diesem Rechner arbeitet, wie `owner` eines Auslösers ihn nennt; `null`, wenn es nicht lesbar ist. */
  actor: v.nullable(v.string()),
  entries: v.array(activation),
  grantsUnreadable,
  problem
})
export type RunsView = v.InferOutput<typeof runsViewSchema>
export type RunsViewChange = v.InferOutput<typeof runsViewChangeSchema>
export type TriggersView = v.InferOutput<typeof triggersViewSchema>

const idOf = ({ run }: MonitoredRun): string => run.runId

/** Die Änderung von `before` zu `after`: nur neue und geänderte Läufe, denn jeder trägt sein ganzes Journal. */
export const runsViewChange = (before: RunsView, after: RunsView): RunsViewChange => ({
  ...after,
  runs: listChange(before.runs, after.runs, idOf)
})
