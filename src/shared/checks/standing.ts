/**
 * Wie es um die Checks eines Projekts bei einem Pull Request steht (checks/06): aus den Definitionen des Ziel-Branches und
 * den Läufen dieses Rechners. Bestanden ist ein Check nur mit einem Lauf für genau diesen Commit, in genau dieser Fassung
 * und ohne Änderungen daneben. Von mehreren gilt der jüngste; einer ohne Ergebnis, etwa ein abgebrochener, nimmt dem
 * davor seines nicht (checks/15). Rein.
 */
import type { CheckDeed, ProjectCheck } from '../pr-checks'
import { shortVersion, type Measurement } from './measurements'
import type { CheckDefinition, OpenGroup, RemoteCheck } from './model'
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

function deedOf(check: CheckDefinition | RemoteCheck): CheckDeed {
  if ('command' in check) return { kind: 'command', value: check.command }
  if ('confirm' in check) return { kind: 'confirm', value: check.confirm }
  if ('document' in check) return { kind: 'document', value: check.document }
  if ('remote' in check) return { kind: 'remote', value: check.remote }
  return 'run' in check ? { kind: 'run', value: check.run } : { kind: 'checks', value: check.checks.join(', ') }
}
/** Was von einem Check schon seine Definition sagt. */
const base = (check: CheckDefinition | RemoteCheck) => {
  const { name, title, required, category, labels, covers, pull, group } = check
  return {
    ...{ name, title, required, does: deedOf(check) },
    ...(category !== undefined && { category }),
    ...(labels && { labels }),
    ...(covers && { covers }),
    ...(pull !== undefined && { own: true as const }),
    ...(group !== undefined && { group }),
    ...(('confirm' in check || 'document' in check) && { manual: true as const })
  }
}
/** Ein Check, der woanders läuft (checks/19). Sein Ergebnis kennt nur, wer die Plattform liest (`withRemote`). */
export const remoteStanding = (check: RemoteCheck): ProjectCheck => ({
  ...base(check),
  remote: check.remote,
  state: 'unavailable'
})

/** Eine offene Gruppe (checks/25), noch ohne ihre Checks; `withGroups` gibt ihr danach deren Ergebnis. */
export const groupStanding = ({ pull: _pull, ...group }: OpenGroup): ProjectCheck => ({ ...group, state: 'empty' })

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

/** Ein Dokument wartet ohne Start auf seinen Leser (checks/24): für jeden Commit von Neuem, bis er es annimmt oder ablehnt. */
function waiting(row: ProjectCheck): ProjectCheck {
  if (row.does?.kind !== 'document' || row.state === 'passed' || row.state === 'failed') return row
  const { run: _run, commit: _commit, durationMs: _duration, because: _because, ...rest } = row
  return { ...rest, state: 'held' }
}

/** `runs` fehlt, wenn sich die Läufe nicht lesen ließen: Dann ist kein Check bestanden. */
export function standings(
  checks: readonly CheckWorkflow[],
  runs: readonly CheckEvidence[] | undefined,
  head: string
): ProjectCheck[] {
  return shown(checks).map((one) =>
    runs ? waiting(standingOf(one, runs, head)) : { ...base(one.check), state: 'unavailable' }
  )
}
