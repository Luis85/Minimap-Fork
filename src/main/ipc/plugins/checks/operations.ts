/**
 * Die Handler der Operationen `checks.*` (checks/04). Definitionen lesen sie mit den Dateien des Aufrufers; alles, was
 * läuft, fragen sie als er am Tor nach (`request.call`): So gelten für einen Check dieselben Rechte und Gründe wie für
 * jeden Workflow.
 */
import type * as v from 'valibot'
import {
  workflowsEffectPlan,
  workflowsListRuns,
  workflowsShowRun
} from '../../../../shared/agent-api/operations/read-the-workflow-runs'
import { workflowsStart } from '../../../../shared/agent-api/operations/start-a-workflow'
import { workflowsCancel } from '../../../../shared/agent-api/operations/steer-a-workflow-run'
import type { AgentCall } from '../../../../shared/agent-api/define-operation'
import type { CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import type { CheckTags } from '../../../../shared/checks/model'
import { checkResult, partsWith, type CheckReport } from '../../../../shared/checks/results'
import { checkOfWorkflow, workflowOfCheck, type CheckWorkflow } from '../../../../shared/checks/workflows'
import { metricsOf } from '../../../../shared/checks/measurements'
import type { checkOperations } from '../../../../shared/plugins/checks/operations'
import type { WithOnward } from '../../../agent-api'
import { checkFiles, readProjectChecks, type InvalidCheck, type Measurements, type WriteFailed } from '../../../checks'
import { agentView } from '../../../ports/data-folder'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { HandlersOf } from '../core-operations'
import { askWorkflows, versionOf } from './ask-workflows'
import type { OriginOf } from './standing'

interface Call extends WithOnward {
  caller: CallerInEnvironment
  scope: { environment: AbsolutePath }
  signal: AbortSignal
}

const DEFAULT_ROWS = 10
const unavailable = { reason: 'unavailable' } as const
const notFound = { reason: 'not-found' } as const
const elsewhere = { reason: 'remote' } as const
const outside = { reason: 'outside-scope' } as const

const scope = async ({ caller: { environment } }: { caller: CallerInEnvironment }) => ({
  environment,
  pageIncluded: true
})

/** Ruft eine Operation der Workflows als der Aufrufer. */
const ask = <Op extends AgentCall>(operation: Op, { call, signal }: Call, input: v.InferInput<Op['input']>) =>
  askWorkflows((id, asked) => call?.(id, asked, { signal }))(operation, input)

function rowOf(one: CheckWorkflow) {
  const { name, title, on, required, ...body } = one.check
  return { ...{ name, title, on, required }, ...body, workflow: versionOf(one) }
}

/** Der Ordner, dessen Checks gemeint sind: der genannte oder der des Aufrufers (checks/13); `undefined`: nicht hier. */
export type FolderOf = (caller: CallerInEnvironment, worktree?: string) => AbsolutePath | undefined

const DAY = 24 * 60 * 60_000
const DEFAULT_DAYS = 30
const HISTORY = 100

/** Welchen Commit ein Lauf von Hand prüfte; ein automatischer nennt ihn selbst. */
function checkedState({ run, commit }: CheckReport, kept: Awaited<ReturnType<Measurements['read']>>) {
  if (commit || !kept) return {}
  const found = kept.origins.find((one) => one.run === run) ?? kept.runs.find((one) => one.run === run)
  return found?.commit ? { commit: found.commit, ...(found.uncommitted && { uncommitted: found.uncommitted }) } : {}
}

/** Welches Feld im Text nicht gilt, in den Worten der Operation. */
function invalid({ problem: { field, reason } }: InvalidCheck) {
  const detail = { path: field === undefined ? '/text' : `/text/${field}` }
  if (reason === 'outside') return { reason: 'outside-scope' as const, detail }
  // Der Name ist schon geprüft, und der Text kommt aus der Eingabe.
  return { reason: reason === 'name' || reason === 'unreadable' ? ('yaml' as const) : reason, detail }
}
const writeFailed = ({ reason, file }: WriteFailed) => ({ reason, detail: { file } })

export function checkHandlers(
  files: EnvironmentFiles,
  measurements: Measurements,
  originOf: OriginOf,
  folderOf: FolderOf
): HandlersOf<typeof checkOperations> {
  const readFor = ({ caller }: Call, folder: AbsolutePath) => readProjectChecks(agentView(files, caller), folder)

  /** Gibt dem Handler den Ordner dieses Aufrufs, oder lehnt einen fremden ab. */
  const inFolder =
    <C extends Call & { input: { worktree?: string | undefined } }, Answer>(
      handle: (call: C, folder: AbsolutePath) => Promise<Answer>
    ) =>
    async (call: C) => {
      const folder = folderOf(call.caller, call.input.worktree)
      return folder ? handle(call, folder) : outside
    }

  const writer = ({ caller }: Call) => checkFiles(agentView(files, caller))

  async function find(
    call: Call,
    folder: AbsolutePath,
    name: string
  ): Promise<CheckWorkflow | typeof unavailable | typeof notFound | typeof elsewhere> {
    const read = await readFor(call, folder)
    if ('reason' in read) return unavailable
    if (read.remotes.some((one) => one.name === name)) return elsewhere
    return read.checks.find(({ check }) => check.name === name) ?? notFound
  }

  /** Der Bericht eines Laufs, der zu einem Check gehört. */
  async function reportOf(call: Call, run: string) {
    const report = await ask(workflowsShowRun, call, { run })
    if ('reason' in report) return report
    return checkOfWorkflow(report.value.run.workflow.id) === undefined ? notFound : report
  }

  /** Die jüngsten Läufe dieses Checks oder aller; `workflows.list-runs` filtert nur nach einem Workflow. */
  async function latest(call: Call, name: string | undefined, limit: number) {
    const found: string[] = []
    let after: string | undefined
    for (;;) {
      const input = {
        limit: 100,
        ...(name !== undefined && { workflow: workflowOfCheck(name) }),
        ...(after && { after })
      }
      const page = await ask(workflowsListRuns, call, input)
      if ('reason' in page) return page
      const { runs, more } = page.value
      found.push(...runs.flatMap(({ runId, workflow }) => (checkOfWorkflow(workflow.id) === undefined ? [] : [runId])))
      after = runs.at(-1)?.runId
      if (!more || !after || found.length >= limit) return { value: found.slice(0, limit) }
    }
  }

  /** Bei einer Gruppe sagt erst die Liste der Läufe, welcher zu welchem Schritt gehört und ob einer anhält. */
  async function withParts(call: Call, results: CheckReport[]) {
    if (!results.some(({ steps }) => steps)) return { value: results }
    const recent = await ask(workflowsListRuns, call, { limit: 100 })
    return 'reason' in recent ? recent : { value: results.map((one) => partsWith(one, recent.value.runs)) }
  }

  /** Die Ergebnisse dieser Läufe, die zu Checks gehören, bei `name` nur die von diesem. */
  async function reports(
    call: Call & { input: { name?: string | undefined; run?: string | undefined } },
    ids: readonly string[],
    known: readonly CheckWorkflow[]
  ) {
    const { name, run } = call.input
    const results: CheckReport[] = []
    for (const id of ids) {
      const report = await reportOf(call, id)
      if ('reason' in report) return report
      const result = checkResult(report.value, known, run !== undefined)
      if (result && (name === undefined || result.name === name)) results.push(result)
    }
    return withParts(call, results)
  }

  return {
    'checks.list': {
      scope,
      run: inFolder(async (call, folder) => {
        const read = await readFor(call, folder)
        if ('reason' in read) return unavailable
        const { category, label } = call.input
        const wanted = (one: CheckTags) =>
          (category === undefined || one.category === category) &&
          (label === undefined || !!one.labels?.includes(label))
        const checks = read.checks.filter(({ check }) => wanted(check)).map(rowOf)
        return { ok: true, value: { checks, remotes: read.remotes.filter(wanted), problems: read.problems } }
      })
    },
    'checks.inspect': {
      scope,
      run: inFolder(async (call, folder) => {
        const one = await find(call, folder, call.input.name)
        if ('reason' in one) return one
        const read = await ask(workflowsEffectPlan, call, versionOf(one))
        if ('reason' in read) return read
        const { granted, calls } = read.value
        const missing = [
          ...(granted ? [] : [one.check.name]),
          ...calls.flatMap((called) => (called.granted ? [] : (checkOfWorkflow(called.definition.id) ?? [])))
        ]
        return { ok: true, value: { ...rowOf(one), approved: !missing.length, missing } }
      })
    },
    'checks.source': {
      scope,
      run: inFolder(async (call, folder) => {
        const read = await writer(call).source({ environment: folder, name: call.input.name })
        if ('reason' in read) return { reason: read.reason }
        const problems = read.value.problems.map(({ file: _file, ...problem }) => problem)
        return { ok: true, value: { ...read.value, problems } }
      })
    },
    'checks.save': {
      scope,
      run: inFolder(async (call, folder) => {
        const saved = await writer(call).save(
          { environment: folder, name: call.input.name },
          call.input.text,
          call.input.revision
        )
        if ('value' in saved) return { ok: true, value: saved.value }
        if (saved.reason === 'invalid') return invalid(saved)
        return saved.reason === 'write-failed' ? writeFailed(saved) : { reason: saved.reason }
      })
    },
    'checks.remove': {
      scope,
      run: inFolder(async (call, folder) => {
        const removed = await writer(call).remove({ environment: folder, name: call.input.name }, call.input.revision)
        if ('value' in removed) return { ok: true, value: removed.value }
        return removed.reason === 'write-failed' ? writeFailed(removed) : { reason: removed.reason }
      })
    },
    'checks.run': {
      scope,
      run: inFolder(async (call, folder) => {
        const one = await find(call, folder, call.input.name)
        if ('reason' in one) return one
        const { environment } = call.scope
        const place = folder === environment ? {} : { worktree: folder }
        const origin = await originOf(folder)
        const started = await ask(workflowsStart, call, { ...versionOf(one), ...place })
        if ('reason' in started) return started
        const { runId } = started.value
        if (origin) await measurements.begun(environment, { ...origin, run: runId })
        return { ok: true, value: { run: runId, ...place } }
      })
    },
    'checks.cancel': {
      scope,
      async run(call) {
        const report = await reportOf(call, call.input.run)
        if ('reason' in report) return report
        const { runId, sequence } = report.value.run
        const done = await ask(workflowsCancel, call, { runId, sequence })
        return 'reason' in done ? done : { ok: true, value: { run: done.value.runId } }
      }
    },
    'checks.results': {
      scope,
      run: inFolder(async (call, folder) => {
        const { name, run, limit = DEFAULT_ROWS } = call.input
        const read = await readFor(call, folder)
        if ('reason' in read) return unavailable
        const ids = run === undefined ? await latest(call, name, limit) : { value: [run] }
        if ('reason' in ids) return ids
        const known = await reports(call, ids.value, read.checks)
        if ('reason' in known) return known
        const kept = await measurements.read(call.scope.environment)
        return { ok: true, value: { results: known.value.map((one) => ({ ...one, ...checkedState(one, kept) })) } }
      })
    },
    'checks.metrics': {
      scope,
      async run(call) {
        const { name, days = DEFAULT_DAYS } = call.input
        const [kept, read] = await Promise.all([
          measurements.read(call.scope.environment),
          readFor(call, folderOf(call.caller) ?? call.scope.environment)
        ])
        if (!kept) return unavailable
        const titles = new Map('reason' in read ? [] : read.checks.map(({ check }) => [check.name, check.title]))
        const titled = <T extends { name: string }>(one: T) => {
          const title = titles.get(one.name)
          return { ...one, ...(title !== undefined && { title }) }
        }
        const names = name === undefined ? new Set(kept.runs.map(({ check }) => check)) : [name]
        const since = Date.now() - days * DAY
        const checks = [...names].toSorted().map((one) => {
          const { history, parts, ...metrics } = metricsOf(one, kept.runs, since)
          if (name === undefined) return titled(metrics)
          const rows = history
            .slice(-HISTORY)
            .map(({ check: _check, calledBy: _by, version: _version, pull: _pull, ...row }) => row)
          return { ...titled(metrics), ...(parts && { parts: parts.map(titled) }), history: rows }
        })
        return { ok: true, value: { checks: checks.filter(({ runs }) => runs > 0 || name !== undefined) } }
      }
    }
  }
}
