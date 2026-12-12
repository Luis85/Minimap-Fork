import { createTriggers, assigned } from '../triggers'
import { createActivations } from '../triggers/storage'
import { automaticQuestion, waitExecutor } from '../triggers/wait'
import type { TriggerSources } from '../triggers/sources'
import type { AbsolutePath } from '../../../shared/brands'
import type { RunControl, RunStart, RunReason, MonitoredRun } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'
import { inputs } from './inputs'
import { createChildCalls } from './children'
import type { EngineEvent } from '../../../shared/workflows/engine'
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
  triggers?: TriggerSources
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
  const { data, environment, library } = parts
  const source = parts.triggers ?? { now: Date.now, read: async () => undefined }
  const executors = [waitExecutor(source), ...parts.executors]
  const actors = createActivations(data, environment)
  const runs = createWorkflowRuns(data, environment)
  const policy = createWorkflowPolicy({
    ...parts,
    runs,
    authority: (input) =>
      assigned(input.definition, actors.read()?.actor)
        ? parts.authority(input)
        : { allowed: false, connected: false, level: 'read-only' }
  })
  const children = createChildCalls({
    library,
    policy,
    runs,
    fields: inputs,
    accept: (result, page) => delivery.accept(result, page)
  })
  const delivery: ReturnType<typeof createDispatch> = createDispatch({
    ...parts,
    runs,
    policy,
    executors,
    callChild: children.invoke,
    changed: (id) => {
      children.observe(id)
      parts.changed(id)
    }
  })
  const existing = runs.list()
  if ('runs' in existing) for (const run of existing.runs) runs.recover(run.runId, run.checkpoints.length)

  async function preview(version: { id: string; version: string }): Promise<{ plan: EffectPlan } | Problem> {
    const doc = await library.version(version)
    if ('reason' in doc) return { reason: 'changed' }
    if (!assigned(doc.definition, actors.read()?.actor)) return { reason: 'denied' }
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
    if (input.kind === 'answer' && automaticQuestion(input.questionId)) return { reason: 'denied' }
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
  const triggers = createTriggers({ ...parts, source, runs, preview, policy, accept: delivery.accept })
  return {
    triggers,
    tick: triggers.tick,
    list,
    preview,
    start,
    control,
    saveSecret: policy.saveSecret,
    revoke: policy.revoke
  }
}
