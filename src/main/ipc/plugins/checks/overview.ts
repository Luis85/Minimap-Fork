/** Die Checks eines Projekts auf einen Blick (checks/14), gelesen am Tor als die Erweiterung selbst. */
import { workflowsEffectPlan, workflowsListRuns } from '../../../../shared/agent-api/operations/read-the-workflow-runs'
import type { AbsolutePath } from '../../../../shared/brands'
import type { ImplOf } from '../../../../shared/capabilities'
import { metricsOf, shortVersion, type Measurement } from '../../../../shared/checks/measurements'
import { openState } from '../../../../shared/checks/results'
import { checkOfWorkflow, startsOn, type CheckWorkflow } from '../../../../shared/checks/workflows'
import type { CheckOverview } from '../../../../shared/pr-checks'
import { readProjectChecks, type Measurements } from '../../../checks'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import { versionOf, type AskWorkflows } from './ask-workflows'

interface Parts {
  files: EnvironmentFiles
  measurements: Pick<Measurements, 'read'>
  asking: (environment: AbsolutePath) => AskWorkflows
}
type Row = CheckOverview['checks'][number]
type Run = Row['runs'][number] & { check: string }

const SHOWN = 5
const RECENT = 100
const TYPICAL_MS = 30 * 24 * 60 * 60_000

export function checkOverview({ files, measurements, asking }: Parts): ImplOf<'project-checks', 'main'>['overview'] {
  async function openRuns(ask: AskWorkflows): Promise<Run[]> {
    const recent = await ask(workflowsListRuns, { limit: RECENT })
    if ('reason' in recent) return []
    const { runs } = recent.value
    return runs.flatMap((run) => {
      const check = checkOfWorkflow(run.workflow.id)
      const state = openState(run, runs)
      if (check === undefined || !state) return []
      const durationMs = Math.max(0, run.durationMs - run.waitedMs)
      return [{ check, run: run.runId, state, startedAt: run.startedAt, durationMs }]
    })
  }
  async function approvalOf(ask: AskWorkflows, one: CheckWorkflow, ended: readonly Measurement[]) {
    const read = await ask(workflowsEffectPlan, versionOf(one))
    if ('reason' in read) return 'unavailable'
    if (read.value.granted && read.value.calls.every(({ granted }) => granted)) return 'granted'
    const { version } = one.definition
    return ended.some((run) => run.version !== undefined && run.version !== shortVersion(version))
      ? 'changed'
      : 'missing'
  }

  return async ({ environment }) => {
    const [read, kept] = await Promise.all([readProjectChecks(files, environment), measurements.read(environment)])
    if ('reason' in read || !kept) return { reason: 'unavailable' }
    const ask = asking(environment)
    const open = await openRuns(ask)
    const checks = await Promise.all(
      read.checks.map(async (one): Promise<Row> => {
        const { name, title, required, on } = one.check
        const ended = kept.runs.filter(({ check }) => check === name)
        const going = open.filter(({ check }) => check === name)
        const known = new Set(ended.map(({ run }) => run))
        const runs = [...going.filter(({ run }) => !known.has(run)), ...ended]
          .toSorted((a, b) => b.startedAt - a.startedAt)
          .slice(0, SHOWN)
          .map(({ run, state, startedAt, durationMs }) => ({ run, state, startedAt, durationMs }))
        const { typicalMs } = metricsOf(name, ended, Date.now() - TYPICAL_MS)
        return {
          ...{ name, title, required, on: startsOn(on), workflow: versionOf(one) },
          ...{ approval: await approvalOf(ask, one, ended), runs },
          ...(typicalMs !== undefined && { typicalMs })
        }
      })
    )
    return { value: { checks, broken: [...new Set(read.problems.map(({ file }) => file))] } }
  }
}
