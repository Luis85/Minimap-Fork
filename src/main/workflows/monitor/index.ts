import * as v from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import type { RunControl, RunStart, RunReason, MonitoredRun } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { EngineValues, EngineEvent } from '../../../shared/workflows/engine'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import { definitionSettingsSchema, valueTypes } from '../../../shared/workflows/settings'
import type { Page } from '../../ports/page'
import type { AppData } from '../../ports/app-data'
import type { WorkflowCipher } from '../../ports/workflow-cipher'
import type { PrepareWorkspace, WorkflowExecutor } from '../executor'
import type { createWorkflowLibrary } from '../library'
import { createWorkflowPolicy } from '../policy'
import type { WorkflowAuthority } from '../policy/plan'
import { createWorkflowRuns } from '../runs'
import { createDispatch } from './dispatch'

interface Parts {
  data: AppData
  environment: AbsolutePath
  owns?: (page: Page | undefined) => boolean
  library: Pick<ReturnType<typeof createWorkflowLibrary>, 'version'>
  cipher?: WorkflowCipher | undefined
  authority: WorkflowAuthority
  prepareWorkspace?: PrepareWorkspace | undefined
  executors: WorkflowExecutor[]
  changed: (runId: string) => void
}
type Problem = { reason: RunReason }
type Changed = { runId: string } | Problem

function inputs(definition: WorkflowDefinition, values: EngineValues) {
  const config = v.safeParse(definitionSettingsSchema, definition.settings ?? {})
  if (!config.success) return undefined
  const { startFields, variables } = config.output
  const result: EngineValues = {}
  for (const [prefix, fields] of [
    ['start', startFields],
    ['vars', variables]
  ] as const) {
    for (const field of fields) {
      const key = prefix + '.' + field.name
      const entry = prefix === 'start' ? (values[key] ?? field.default) : field.default
      if (entry === undefined && !field.required) continue
      if (field['secret'] || field['sensitive'] || field['secretRef'] || !v.is(valueTypes[field.type], entry))
        return undefined
      if (typeof entry !== 'string' && typeof entry !== 'boolean' && typeof entry !== 'number') return undefined
      result[key] = entry
    }
  }
  return Object.keys(values).every((key) => key.startsWith('start.') && Object.hasOwn(result, key)) ? result : undefined
}

function controlEvent(input: RunControl, revision: number): EngineEvent | undefined {
  const address = { runId: input.runId, revision }
  switch (input.kind) {
    case 'fork':
    case 'restart':
      return undefined
    case 'answer':
      return {
        ...address,
        kind: 'answer',
        invocationId: input.invocationId,
        questionId: input.questionId,
        answer: input.answer
      }
    case 'reconcile':
      return { ...address, kind: 'reconcile', invocationId: input.invocationId, outcome: input.outcome }
    case 'retry':
      return { ...address, kind: 'retry', invocationId: input.invocationId, safeToRepeat: true }
    case 'pause':
    case 'resume':
    case 'stop':
    case 'cancel':
      return { ...address, kind: input.kind }
  }
}

export function createRunMonitor(parts: Parts) {
  const { data, environment, library, executors } = parts
  const runs = createWorkflowRuns(data, environment)
  const policy = createWorkflowPolicy({ ...parts, runs })
  const delivery = createDispatch({ ...parts, runs, policy })
  const existing = runs.list()
  if ('runs' in existing) for (const run of existing.runs) runs.recover(run.runId, run.checkpoints.length)

  async function preview(version: { id: string; version: string }): Promise<{ plan: EffectPlan } | Problem> {
    const doc = await library.version(version)
    if ('reason' in doc) return { reason: 'changed' }
    const ready = doc.definition.nodes.every(
      (n) =>
        ['start', 'end', 'parallel', 'exclusive', 'subprocess'].includes(n.kind) ||
        executors.some((e) => e.available(n))
    )
    if (!ready) return { reason: 'unavailable' }
    return policy.preview(version)
  }

  async function start(input: RunStart, page?: Page): Promise<Changed> {
    const { id, version } = input.plan
    const ready = await preview({ id, version })
    if ('reason' in ready) return ready
    if (ready.plan.file !== input.plan.file) return { reason: 'changed' }
    if (!ready.plan.permissions.every((p) => input.keys.includes(p.key))) return { reason: 'denied' }
    const doc = await library.version({ id, version })
    if ('reason' in doc || doc.file !== ready.plan.file) return { reason: 'changed' }
    const fields = inputs(doc.definition, input.values)
    if (!fields) return { reason: 'inputs' }
    const grant = await policy.approve(ready.plan, input.keys)
    if ('reason' in grant) return grant
    return delivery.accept(runs.start(doc.definition, crypto.randomUUID(), fields, undefined, ready.plan), page)
  }

  function list(): { items: MonitoredRun[] } | Problem {
    const result = runs.list()
    if ('reason' in result) return result
    const items: MonitoredRun[] = []
    for (const run of result.runs) {
      const usage = policy.usage(run.runId)
      if ('reason' in usage) return { reason: 'unavailable' }
      items.push({ run, usage: usage.entries })
    }
    return { items: items.reverse() }
  }

  function control(input: RunControl, page?: Page): Changed {
    const { runId, sequence, kind } = input
    if (kind === 'fork') return delivery.accept(runs.fork(runId, sequence, crypto.randomUUID()), page)
    if (kind === 'restart') return delivery.accept(runs.restart(runId, sequence, crypto.randomUUID()), page)
    const current = runs.get(runId)
    if ('reason' in current) return current
    const last = current.run.checkpoints.at(-1)
    if (!last || last.sequence !== sequence) return { reason: 'conflict' }
    const event = controlEvent(input, last.state.revision)
    if (!event) return { reason: 'invalidTransition' }
    const changed = delivery.accept(runs.apply(event, sequence), page)
    if ('runId' in changed) {
      if (kind === 'resume') delivery.resume(runId, page)
      if (kind === 'stop' || kind === 'cancel') delivery.stop(runId)
    }
    return changed
  }
  return { list, preview, start, control, saveSecret: policy.saveSecret, revoke: policy.revoke }
}
