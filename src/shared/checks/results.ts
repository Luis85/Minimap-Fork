/**
 * Das Ergebnis eines Checks aus dem Bericht seines Laufs (checks/04). Der Lauf selbst kennt nur Schritte und Werte; hier
 * wird daraus bestanden, durchgefallen oder nicht gelaufen. Bestanden und durchgefallen sind die einzigen Ergebnisse, und
 * jeder abgeschlossene Lauf hat genau eines (checks/15); alle übrigen Worte heißen: keines. Rein.
 */
import type * as v from 'valibot'
import type { runReportSchema, runSummarySchema } from '../workflows/run-report'
import type { CheckDefinition } from './model'
import { checkOfStep, checkOfWorkflow, CONFIRM_STEP, SCRIPT_STEP, stepOfCheck, type CheckWorkflow } from './workflows'

/** `held`: Er wartet, `blockedBy` sagt worauf. `broken`: Er endete ohne Ergebnis. */
export const CHECK_STATES = ['running', 'held', 'passed', 'failed', 'cancelled', 'broken'] as const
type CheckState = (typeof CHECK_STATES)[number]
export const STEP_STATES = ['running', 'held', 'passed', 'failed', 'broken', 'not-run'] as const
type StepState = (typeof STEP_STATES)[number]

type Report = v.InferOutput<typeof runReportSchema>
type ReportStep = Report['steps'][number]

interface CheckStep {
  name: string
  state: StepState
  durationMs?: number
  /** Der Lauf dieses Checks. */
  run?: string
}

/** Steht statt einer Notiz: Die Frage eines Laufs verlangt eine Begründung, eine Sichtprüfung nicht. */
export const NO_NOTE = '-'

const verdict = (passed: boolean | undefined) => {
  if (passed === undefined) return 'broken'
  return passed ? 'passed' : 'failed'
}

/** Das eine Ergebnis eines Schritts. Läufe von vor checks/15 nennen nur den Exit-Code. */
function passedOf(report: Report, step: string): boolean | undefined {
  const value = report.values[`${step}.passed`]
  if (typeof value === 'boolean') return value
  const exitCode = exitCodeOf(report, step)
  return exitCode === undefined ? undefined : exitCode === 0
}

function exitCodeOf({ values }: Report, step: string): number | undefined {
  const value = values[`${step}.exitCode`]
  return typeof value === 'number' ? value : undefined
}

const OPEN: Readonly<Record<Report['run']['status'], CheckState | undefined>> = {
  running: 'running',
  waiting: 'held',
  blocked: 'held',
  paused: 'held',
  stopped: 'cancelled',
  cancelled: 'cancelled',
  failed: 'broken',
  rejected: 'broken',
  completed: undefined
}

function stepState(step: ReportStep, passed: boolean | undefined): StepState {
  if (step.state === 'completed') return verdict(passed)
  if (step.state === 'running') return 'running'
  return step.state === 'waiting' || step.state === 'unknown' ? 'held' : 'broken'
}

/** `names`: die Checks der Gruppe, wie sie der Reihe nach laufen. */
function groupSteps(report: Report, names: readonly string[]): CheckStep[] {
  return names.map((name) => {
    const id = stepOfCheck(name)
    const step = report.steps.findLast(({ nodeId }) => nodeId === id)
    if (!step) return { name, state: 'not-run' }
    return { name, state: stepState(step, passedOf(report, id)), durationMs: step.durationMs }
  })
}

/** Aus dem heutigen Stand nur, wenn der Lauf ihn meint; sonst die Checks, die begonnen haben. */
/** Was der Mensch zu einer Sichtprüfung schrieb. */
const noteOf = ({ steps }: Report) =>
  steps.findLast(({ nodeId, decision }) => nodeId === CONFIRM_STEP && decision)?.evidence

function groupNames(report: Report, check: CheckDefinition | undefined): readonly string[] {
  if (check) return 'checks' in check ? check.checks : []
  return report.steps.flatMap(({ nodeId }) => checkOfStep(nodeId) ?? [])
}

/** `undefined`: Der Lauf gehört zu keinem Check. `known` sind die heutigen Checks, `detailed` nennt die Ausgabe. */
export function checkResult(report: Report, known: readonly CheckWorkflow[], detailed: boolean) {
  const { run, values, shortened } = report
  const name = checkOfWorkflow(run.workflow.id)
  if (name === undefined) return undefined
  const { version } = run.workflow
  const same = known.find(({ check, definition }) => check.name === name && definition.version === version)
  const steps = groupSteps(report, groupNames(report, same?.check))
  const manual = report.steps.some(({ nodeId }) => nodeId === CONFIRM_STEP)
  const own = manual ? CONFIRM_STEP : SCRIPT_STEP
  const last = steps.findLast(({ state }) => state === 'passed' || state === 'failed')
  const passed = steps.length ? last && last.state === 'passed' : passedOf(report, own)
  const exitCode = exitCodeOf(report, SCRIPT_STEP)
  const written = noteOf(report)
  const note = written === NO_NOTE ? undefined : written
  const output = values[`${SCRIPT_STEP}.output`]
  const cut = values[`${SCRIPT_STEP}.truncated`] === true || shortened.includes(`${SCRIPT_STEP}.output`)
  return {
    ...{ run: run.runId, name, title: run.workflow.name, version, current: same !== undefined },
    state: OPEN[run.status] ?? verdict(passed),
    ...(manual && { manual }),
    ...(run.status === 'completed' && exitCode !== undefined && { exitCode }),
    ...(run.blockedBy && { blockedBy: run.blockedBy }),
    ...{ startedAt: run.startedAt, endedAt: run.endedAt, calledBy: run.calledBy },
    ...{ durationMs: Math.max(0, run.durationMs - run.waitedMs), waitedMs: run.waitedMs },
    ...{ pull: run.pull, commit: run.commit, worktree: run.worktree },
    ...(steps.length > 0 && { steps }),
    ...(detailed && note !== undefined && { note }),
    ...(detailed && typeof output === 'string' && { output, shortened: cut })
  }
}

export type CheckReport = NonNullable<ReturnType<typeof checkResult>>
type Summary = v.InferOutput<typeof runSummarySchema>

const isHeld = ({ status }: Summary) => OPEN[status] === 'held'

/** Der Lauf unter `id`, der gerade anhält. */
function heldBelow(id: string, runs: readonly Summary[]): Summary | undefined {
  const below = runs.filter(({ calledBy }) => calledBy === id)
  return below.find(isHeld) ?? below.map((run) => heldBelow(run.runId, runs)).find(Boolean)
}

/** Ob ein Check noch läuft oder wartet, aus der Kurzform seines Laufs; `undefined`, wenn er beendet ist. */
export function openState(run: Summary, runs: readonly Summary[]): 'running' | 'held' | undefined {
  if (isHeld(run)) return 'held'
  if (run.status !== 'running') return undefined
  return heldBelow(run.runId, runs) ? 'held' : 'running'
}

/**
 * Eine Gruppe mit den Läufen ihrer Checks aus `runs`. Hält einer davon an, hält auch sie an; ihr eigener Lauf hieße sonst
 * für immer `running`.
 */
export function partsWith(result: CheckReport, runs: readonly Summary[]): CheckReport {
  if (!result.steps) return result
  const below = new Map(
    runs.flatMap(({ calledBy, workflow, runId }) =>
      calledBy === result.run ? [[checkOfWorkflow(workflow.id), runId] as const] : []
    )
  )
  const steps = result.steps.map((step) => {
    const run = below.get(step.name)
    return { ...step, ...(run !== undefined && { run }) }
  })
  const held = result.state === 'running' ? heldBelow(result.run, runs) : undefined
  if (!held) return { ...result, steps }
  return {
    ...result,
    state: 'held',
    ...(held.blockedBy && { blockedBy: held.blockedBy }),
    steps: steps.map((step) => (step.state === 'running' ? { ...step, state: 'held' } : step))
  }
}
