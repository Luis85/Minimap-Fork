import * as v from 'valibot'

/** Eine Zeile je Workflow-Verweis im Ticket. Die Auswertung erteilt keine Freigabe. */
export const prCheckSchema = v.object({
  path: v.string(),
  label: v.string(),
  workflow: v.string(),
  required: v.boolean(),
  state: v.picklist(['missing', 'running', 'failed', 'cancelled', 'stale', 'passed', 'unavailable']),
  runId: v.exactOptional(v.string())
})
export type PrCheck = v.InferOutput<typeof prCheckSchema>
export function passed(checks: readonly Pick<PrCheck, 'required' | 'state'>[] | readonly ProjectCheck[]) {
  return checks.every((check) => !check.required || check.state === 'passed')
}

/**
 * `missing`: für diesen Pull Request noch nicht gelaufen; `stale`: gelaufen, aber nicht so, dass es zählt (`because`);
 * `approval`: Der Mensch hat diese Fassung hier noch nicht freigegeben; `held`: Er wartet; `broken`: Er endete ohne
 * Ergebnis; `unavailable`: nicht zu ermitteln.
 */
const PROJECT_CHECK_STATES = [
  'passed',
  'failed',
  'running',
  'held',
  'approval',
  'cancelled',
  'broken',
  'stale',
  'missing',
  'unavailable'
] as const
/**
 * Warum ein Ergebnis veraltet ist: `commit`, es gilt einem anderen; `definition`, einer anderen Fassung des Checks als der
 * des Ziel-Branches; `uncommitted`, der Ordner hatte auch Änderungen, die in keinem Commit stehen.
 */
const STALE_REASONS = ['commit', 'definition', 'uncommitted'] as const

/** Ein Check des Projekts beim Pull Request (checks/06). Ob es ihn gibt und ob er Pflicht ist, sagt der Ziel-Branch. */
export const projectCheckSchema = v.object({
  name: v.string(),
  title: v.string(),
  required: v.boolean(),
  state: v.picklist(PROJECT_CHECK_STATES),
  because: v.exactOptional(v.picklist(STALE_REASONS)),
  /** Der Lauf dahinter, der geprüfte Commit und die Dauer ohne Warten. */
  run: v.exactOptional(v.string()),
  commit: v.exactOptional(v.string()),
  durationMs: v.exactOptional(v.number())
})
export type ProjectCheck = v.InferOutput<typeof projectCheckSchema>

/**
 * Ein Check, wie ihn die Plattform meldet (azure-devops/07): bei GitHub ein Check-Run oder Commit-Status, bei Azure DevOps
 * eine Policy, ein Lauf oder ein externer Status. `required` fehlt, wenn die Plattform die Pflicht nicht nennt.
 */
export const platformCheckSchema = v.object({
  name: v.string(),
  state: v.picklist(['passed', 'failed', 'running', 'cancelled', 'stale', 'skipped', 'not-applicable', 'unknown']),
  required: v.exactOptional(v.boolean())
})
export type PlatformCheck = v.InferOutput<typeof platformCheckSchema>

/** Bestanden heißt: mindestens ein Check, und alle sind bestanden. Nur was nicht anwendbar ist, zählt nicht mit. */
export function allPassed(checks: readonly PlatformCheck[]): boolean {
  const counted = checks.filter(({ state }) => state !== 'not-applicable')
  return counted.length > 0 && counted.every(({ state }) => state === 'passed')
}
