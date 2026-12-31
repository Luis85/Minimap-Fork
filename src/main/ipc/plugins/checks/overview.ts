/** Die Checks eines Projekts auf einen Blick (checks/14), gelesen am Tor als die Erweiterung selbst. */
import { workflowsEffectPlan, workflowsListRuns } from '../../../../shared/agent-api/operations/read-the-workflow-runs'
import type { AbsolutePath } from '../../../../shared/brands'
import type { ImplOf } from '../../../../shared/capabilities'
import { metricsOf, shortVersion, type Measurement, type RunOrigin } from '../../../../shared/checks/measurements'
import { openState } from '../../../../shared/checks/results'
import { checkOfWorkflow, startsOn, type CheckWorkflow } from '../../../../shared/checks/workflows'
import type { CheckOverview } from '../../../../shared/pr-checks'
import { readProjectChecks, type Measurements } from '../../../checks'
import { versionOf, type AskWorkflows } from './ask-workflows'
import { pullPlace, type PullPlaces } from './folder'
import { groupRows } from './open-groups'

interface Parts extends PullPlaces {
  measurements: Pick<Measurements, 'read'>
  asking: (environment: AbsolutePath) => AskWorkflows
}
type Row = CheckOverview['checks'][number]
type Run = Row['runs'][number] & { check: string; asks: Row['asks']; worktree?: string | undefined }

const SHOWN = 5
const RECENT = 100
const TYPICAL_MS = 30 * 24 * 60 * 60_000

export function checkOverview(parts: Parts): ImplOf<'project-checks', 'main'>['overview'] {
  const { files, measurements, asking } = parts
  async function openRuns(ask: AskWorkflows, origins: readonly RunOrigin[]): Promise<Run[]> {
    const recent = await ask(workflowsListRuns, { limit: RECENT })
    if ('reason' in recent) return []
    const { runs } = recent.value
    const byId = new Map(runs.map((run) => [run.runId, run]))
    /** Den Stand kennt der Lauf, den der Auslöser begann; in einer Gruppe ist das der oberste. */
    const first = (run: (typeof runs)[number]): (typeof runs)[number] => {
      const caller = run.commit ? undefined : byId.get(run.calledBy ?? '')
      return caller ? first(caller) : run
    }
    return runs.flatMap((run) => {
      const check = checkOfWorkflow(run.workflow.id)
      const state = openState(run, runs)
      if (check === undefined || !state) return []
      const durationMs = Math.max(0, run.durationMs - run.waitedMs)
      const { runId } = run
      const top = first(run)
      const { pull, commit = origins.find((one) => one.run === top.runId)?.commit } = top
      const asked = { run: runId, ...(pull && { pull }), ...(commit && { commit }) }
      const asks = run.status === 'waiting' ? [asked] : []
      return [{ check, run: runId, state, startedAt: run.startedAt, durationMs, asks, worktree: run.worktree }]
    })
  }
  async function approvalOf(ask: AskWorkflows, one: CheckWorkflow, ended: readonly Measurement[]) {
    // Ein Dokument führt nichts aus; wer es annimmt, gibt es damit frei.
    if ('document' in one.check) return 'granted'
    const read = await ask(workflowsEffectPlan, versionOf(one))
    if ('reason' in read) return 'unavailable'
    if (read.value.granted && read.value.calls.every(({ granted }) => granted)) return 'granted'
    const { version } = one.definition
    return ended.some((run) => run.version !== undefined && run.version !== shortVersion(version))
      ? 'changed'
      : 'missing'
  }

  return async ({ environment, pull }) => {
    const place = pull === undefined ? { folder: environment } : await pullPlace(parts, environment, pull)
    if (!place) return { reason: 'no-branch' }
    const { folder } = place
    const worktree = folder === environment ? undefined : folder
    const [read, kept] = await Promise.all([readProjectChecks(files, folder, { pull }), measurements.read(environment)])
    if ('reason' in read || !kept) return { reason: 'unavailable' }
    /** Zwei Pull Requests können je einen Check desselben Namens haben: Es zählt, was im eigenen Ordner lief. */
    const here = (run: { worktree?: string | undefined }) => pull === undefined || run.worktree === worktree
    const ask = asking(environment)
    const open = (await openRuns(ask, kept.origins)).filter(here)
    const past = kept.runs.filter(here)
    const own = read.checks.filter(({ check }) => check.pull === pull)
    const checks = await Promise.all(
      own.map(async (one): Promise<Row> => {
        const { name, title, required, on } = one.check
        const ended = past.filter(({ check }) => check === name)
        const going = open.filter(({ check }) => check === name)
        const known = new Set(ended.map(({ run }) => run))
        const runs = [...going.filter(({ run }) => !known.has(run)), ...ended]
          .toSorted((a, b) => b.startedAt - a.startedAt)
          .slice(0, SHOWN)
          .map(({ run, state, startedAt, durationMs }) => ({ run, state, startedAt, durationMs }))
        const { typicalMs } = metricsOf(name, ended, Date.now() - TYPICAL_MS)
        return {
          ...{ name, title, required, on: startsOn(on), workflow: versionOf(one) },
          ...('confirm' in one.check && { confirm: one.check.confirm }),
          ...('document' in one.check && { document: one.check.document }),
          asks: 'confirm' in one.check ? going.flatMap(({ asks }) => asks) : [],
          ...{ approval: await approvalOf(ask, one, ended), runs },
          ...(typicalMs !== undefined && { typicalMs })
        }
      })
    )
    const broken = [...new Set(read.problems.filter((one) => one.pull === pull).map(({ file }) => file))]
    const groups = pull === undefined ? await groupRows(files, folder, read.groups) : []
    return { value: { checks, groups, broken, ...(worktree && { worktree }) } }
  }
}
