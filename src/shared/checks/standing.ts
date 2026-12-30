/**
 * Wie es um die Checks eines Projekts bei einem Pull Request steht (checks/06): aus den Definitionen des Ziel-Branches und
 * den Läufen dieses Rechners. Bestanden ist ein Check nur mit einem Lauf für genau diesen Commit, in genau dieser Fassung
 * und ohne Änderungen daneben. Von mehreren gilt der jüngste; einer ohne Ergebnis, etwa ein abgebrochener, nimmt dem
 * davor seines nicht (checks/15). Rein.
 */
import type { ProjectCheck } from '../pr-checks'
import { shortVersion, type Measurement } from './measurements'
import type { CheckDefinition } from './model'
import type { CheckWorkflow } from './workflows'

/** Ein Lauf eines Checks, beendet oder noch offen. `own`: Er lief für diesen Pull Request oder in dessen Ordner. */
export interface CheckEvidence extends Pick<
  Measurement,
  'run' | 'check' | 'startedAt' | 'durationMs' | 'commit' | 'uncommitted' | 'version'
> {
  state: Measurement['state'] | 'running' | 'held'
  own: boolean
}

/** Was nur als Teil einer Gruppe da ist, steht in ihr und nicht noch einmal daneben. */
function shown(checks: readonly CheckWorkflow[]): CheckWorkflow[] {
  const grouped = new Set(checks.flatMap(({ check }) => ('checks' in check ? check.checks : [])))
  return checks.filter(({ check: { name, on, required } }) => required || on.length > 0 || !grouped.has(name))
}

function because({ commit, version }: CheckEvidence, head: string, wanted: string): ProjectCheck['because'] {
  if (commit !== head) return 'commit'
  return version === wanted ? 'uncommitted' : 'definition'
}

const base = (check: CheckDefinition) => {
  const { name, title, required } = check
  return { name, title, required, ...('confirm' in check && { manual: true as const }) }
}
const withoutResult = ({ state }: CheckEvidence) => state === 'cancelled' || state === 'broken'

function standingOf({ check, definition }: CheckWorkflow, runs: readonly CheckEvidence[], head: string): ProjectCheck {
  const wanted = shortVersion(definition.version)
  const mine = runs.filter((one) => one.check === check.name).toSorted((a, b) => b.startedAt - a.startedAt)
  const exact = mine.filter((one) => one.commit === head && one.version === wanted && !one.uncommitted)
  const counts = exact.find((one) => !withoutResult(one)) ?? exact[0]
  const latest = counts ?? mine.find((one) => one.own || one.commit === head)
  if (!latest) return { ...base(check), state: 'missing' }
  const { run, commit, durationMs } = latest
  const known = { run, durationMs, ...(commit !== undefined && { commit }) }
  if (counts) return { ...base(check), ...known, state: counts.state }
  return { ...base(check), ...known, state: 'stale', because: because(latest, head, wanted)! }
}

/** `runs` fehlt, wenn sich die Läufe nicht lesen ließen: Dann ist kein Check bestanden. */
export function standings(
  checks: readonly CheckWorkflow[],
  runs: readonly CheckEvidence[] | undefined,
  head: string
): ProjectCheck[] {
  return shown(checks).map((one) => (runs ? standingOf(one, runs, head) : { ...base(one.check), state: 'unavailable' }))
}
