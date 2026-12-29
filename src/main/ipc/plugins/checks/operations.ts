/**
 * Die Handler der Operationen `checks.*` (checks/04). Definitionen lesen sie mit den Dateien des Aufrufers; alles, was
 * läuft, fragen sie als er am Tor nach (`request.call`): So gelten für einen Check dieselben Rechte und Gründe wie für
 * jeden Workflow.
 */
import * as v from 'valibot'
import {
  workflowsEffectPlan,
  workflowsListRuns,
  workflowsShowRun
} from '../../../../shared/agent-api/operations/read-the-workflow-runs'
import { workflowsStart } from '../../../../shared/agent-api/operations/start-a-workflow'
import { workflowsCancel } from '../../../../shared/agent-api/operations/steer-a-workflow-run'
import { AGENT_API_REASONS, type AgentApiReason, type AgentCall } from '../../../../shared/agent-api/define-operation'
import type { CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import { checkResult, heldWith, type CheckReport } from '../../../../shared/checks/results'
import { checkOfWorkflow, workflowOfCheck, type CheckWorkflow } from '../../../../shared/checks/workflows'
import type { checkOperations } from '../../../../shared/plugins/checks/operations'
import { contributedFile } from '../../../../shared/workflows/contributed'
import type { WithOnward } from '../../../agent-api'
import { readProjectChecks } from '../../../checks'
import { agentView } from '../../../ports/data-folder'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { HandlersOf } from '../core-operations'

interface Call extends WithOnward {
  caller: CallerInEnvironment
  scope: { environment: AbsolutePath }
  signal: AbortSignal
}
type OwnReason<Op extends AgentCall> = keyof Op['reasons'] & string

const DEFAULT_ROWS = 10
const unavailable = { reason: 'unavailable' } as const
const notFound = { reason: 'not-found' } as const

const scope = async ({ caller: { environment } }: { caller: CallerInEnvironment }) => ({
  environment,
  pageIncluded: true
})

/** Ruft eine Operation der Workflows als der Aufrufer; ihre Gründe und die des Tors kommen unverändert zurück. */
async function ask<Op extends AgentCall>(
  operation: Op,
  { call, signal }: Call,
  input: v.InferInput<Op['input']>
): Promise<{ value: v.InferOutput<Op['output']> } | { reason: OwnReason<Op> | AgentApiReason }> {
  const answer = await call?.(operation.id, input, { signal })
  if (!answer) return { reason: 'operation-failed' }
  if ('reason' in answer) {
    const known = [...Object.keys(operation.reasons), ...AGENT_API_REASONS].includes(answer.reason)
    return { reason: known ? (answer.reason as OwnReason<Op> | AgentApiReason) : 'operation-failed' }
  }
  const read = v.safeParse(operation.output, answer.value)
  return read.success ? { value: read.output } : { reason: 'operation-failed' }
}

const versionOf = ({ definition: { id, version } }: CheckWorkflow) => ({
  ...{ id, version },
  file: contributedFile({ id, version })
})

function rowOf(one: CheckWorkflow) {
  const { name, title, on, required, ...body } = one.check
  return { ...{ name, title, on, required }, ...body, workflow: versionOf(one) }
}

export function checkHandlers(files: EnvironmentFiles): HandlersOf<typeof checkOperations> {
  const readFor = ({ caller, scope: { environment } }: Call) => readProjectChecks(agentView(files, caller), environment)

  async function find(call: Call, name: string): Promise<CheckWorkflow | typeof unavailable | typeof notFound> {
    const read = await readFor(call)
    if ('reason' in read) return unavailable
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

  /** Läuft eine Gruppe noch, sagt erst die Liste der Läufe, ob ein Check darunter anhält. */
  async function withHeld(call: Call, results: CheckReport[]) {
    if (!results.some(({ state, steps }) => state === 'running' && steps)) return results
    const recent = await ask(workflowsListRuns, call, { limit: 100 })
    return 'reason' in recent ? recent : results.map((one) => heldWith(one, recent.value.runs))
  }

  return {
    'checks.list': {
      scope,
      async run(call) {
        const read = await readFor(call)
        if ('reason' in read) return unavailable
        return { ok: true, value: { checks: read.checks.map(rowOf), problems: read.problems } }
      }
    },
    'checks.inspect': {
      scope,
      async run(call) {
        const one = await find(call, call.input.name)
        if ('reason' in one) return one
        const read = await ask(workflowsEffectPlan, call, versionOf(one))
        if ('reason' in read) return read
        const { granted, calls } = read.value
        const missing = [
          ...(granted ? [] : [one.check.name]),
          ...calls.flatMap((called) => (called.granted ? [] : (checkOfWorkflow(called.definition.id) ?? [])))
        ]
        return { ok: true, value: { ...rowOf(one), approved: !missing.length, missing } }
      }
    },
    'checks.run': {
      scope,
      async run(call) {
        const one = await find(call, call.input.name)
        if ('reason' in one) return one
        const started = await ask(workflowsStart, call, versionOf(one))
        return 'reason' in started ? started : { ok: true, value: { run: started.value.runId } }
      }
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
      async run(call) {
        const { name, run, limit = DEFAULT_ROWS } = call.input
        const read = await readFor(call)
        if ('reason' in read) return unavailable
        const ids = run === undefined ? await latest(call, name, limit) : { value: [run] }
        if ('reason' in ids) return ids
        const results: CheckReport[] = []
        for (const id of ids.value) {
          const report = await reportOf(call, id)
          if ('reason' in report) return report
          const result = checkResult(report.value, read.checks, run !== undefined)
          if (result && (name === undefined || result.name === name)) results.push(result)
        }
        const known = await withHeld(call, results)
        return 'reason' in known ? known : { ok: true, value: { results: known } }
      }
    }
  }
}
