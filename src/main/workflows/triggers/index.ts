import type { AbsolutePath } from '../../../shared/brands'
import type { RunReason, RunStart, CatchUp } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import { triggerOf } from '../../../shared/workflows/triggers'
import type { AppData } from '../../ports/app-data'
import type { Page } from '../../ports/page'
import type { createWorkflowLibrary } from '../library'
import type { createWorkflowRuns } from '../runs'
import type { createWorkflowPolicy } from '../policy'
import type { createDispatch } from '../monitor/dispatch'
import { inputs } from '../monitor/inputs'
import type { TriggerSources } from './sources'
import { createActivations, type Activation } from './storage'
import { resumeWaits } from './wait'
import { baseline, circular, collectEvents } from './events'

type Failure = { reason: RunReason }
type Outcome = { ok: true } | Failure
interface Parts {
  environment: AbsolutePath
  data: AppData
  owns?: ((page: Page | undefined) => boolean) | undefined
  library: Pick<ReturnType<typeof createWorkflowLibrary>, 'version'>
  policy: ReturnType<typeof createWorkflowPolicy>
  runs: ReturnType<typeof createWorkflowRuns>
  accept: ReturnType<typeof createDispatch>['accept']
  preview: (target: { id: string; version: string }) => Promise<{ plan: EffectPlan } | Failure>
  source: TriggerSources
  changed: (runId: string) => void
}

export function assigned(doc: WorkflowDefinition, actor: string | undefined) {
  const trigger = triggerOf(doc)
  return !!trigger && (!trigger.owner || trigger.owner === actor)
}

export function createTriggers(parts: Parts) {
  const { data, environment, source, runs, policy, accept } = parts
  const storage = createActivations(data, environment)

  function status() {
    const state = storage.identify()
    if (!state) return { reason: 'unavailable' } as const
    const entries = state.entries.map(({ file, id, version, status, next, missed }) => ({
      file,
      id,
      version,
      status,
      next,
      missed
    }))
    return { actor: state.actor, entries }
  }

  async function activate(input: RunStart): Promise<Outcome> {
    const { id, version, file } = input.plan
    const state = storage.identify()
    if (!state) return { reason: 'unavailable' }
    const doc = await parts.library.version({ id, version })
    if ('reason' in doc || doc.file !== file) return { reason: 'changed' }
    const trigger = triggerOf(doc.definition)
    if (!trigger || trigger.kind === 'manual' || circular(trigger, doc.definition))
      return { reason: 'invalidDefinition' }
    if (!assigned(doc.definition, state.actor)) return { reason: 'denied' }
    if (!inputs(doc.definition, {}) || Object.keys(input.values).length) return { reason: 'inputs' }
    const all = runs.list()
    if ('reason' in all) return all
    const initial = await baseline(trigger, source, all.runs)
    if (!initial) return { reason: 'unavailable' }
    const live = await parts.preview({ id, version })
    if ('reason' in live) return live
    if (live.plan.file !== file) return { reason: 'changed' }
    if (!live.plan.permissions.length) return { reason: 'denied' }
    if (!live.plan.permissions.every((p) => input.keys.includes(p.key))) return { reason: 'denied' }
    const grant = await policy.approve(live.plan, input.keys)
    if ('reason' in grant) return grant
    const row: Activation = {
      id,
      version,
      file,
      actor: state.actor,
      keys: input.keys,
      environment,
      trigger,
      ...initial,
      missed: 0,
      status: 'active',
      nonce: crypto.randomUUID()
    }
    if (!storage.register(row)) return { reason: 'unavailable' }
    parts.changed('')
    return { ok: true }
  }

  function pause(row: Activation): Outcome {
    if (storage.replace(row, { status: 'paused' })) parts.changed('')
    return { reason: 'changed' }
  }

  async function verify(row: Activation) {
    const target = { id: row.id, version: row.version }
    const doc = await parts.library.version(target)
    if ('reason' in doc || doc.file !== row.file || !assigned(doc.definition, row.actor)) return undefined
    const result = await parts.preview(target)
    if ('reason' in result || result.plan.file !== row.file) return undefined
    const { plan } = result
    if (!plan.permissions.length) return undefined
    if (!plan.permissions.every((p) => row.keys.includes(p.key)) || !policy.granted(plan)) return undefined
    const fields = inputs(doc.definition, {})
    return fields ? { fields, definition: doc.definition, plan } : undefined
  }

  async function check(row: Activation, page?: Page, decision?: CatchUp['decision']): Promise<Outcome> {
    const all = runs.list()
    if ('reason' in all) return all
    const update = await collectEvents(row, source, all.runs, decision)
    const checked = await verify(row)
    if (!checked) return pause(row)
    if (!update) return { ok: true }
    if (parts.owns && !parts.owns(page)) return { reason: 'denied' }
    // Reserviere die Ereignisse vor der ersten Übergabe. Nach einem Absturz
    // oder unklarem Start darf kein zweiter Auftrag für dasselbe Ereignis entstehen.
    const reserved = storage.replace(row, update.patch)
    if (!reserved) return { reason: 'conflict' }
    parts.changed('')
    for (const event of update.events) {
      const current = await verify(reserved)
      if (!current) return pause(reserved)
      if (!storage.read()?.entries.some((e) => e.nonce === reserved.nonce) || (parts.owns && !parts.owns(page)))
        return { reason: 'conflict' }
      const { definition, fields, plan } = current
      const result = accept(
        runs.start(definition, crypto.randomUUID(), fields, undefined, plan, undefined, event),
        page
      )
      if ('reason' in result) return pause(reserved)
    }
    return { ok: true }
  }

  async function tick(page?: Page) {
    const state = storage.read()
    if (!state || (parts.owns && !parts.owns(page))) return
    for (const entry of state.entries) {
      if (entry.status === 'paused') continue
      if (entry.status === 'active') await check(entry, page)
      else if (!(await verify(entry))) pause(entry)
    }
    const all = runs.list()
    if ('reason' in all) return
    for (const run of all.runs) {
      if (parts.owns && !parts.owns(page)) return
      await resumeWaits(source, run, runs, accept, page)
    }
  }

  async function catchUp(input: CatchUp, page?: Page): Promise<Outcome> {
    const row = storage.read()?.entries.find((r) => r.file === input.file)
    if (!row || row.status !== 'waiting' || row.next !== input.next) return { reason: 'conflict' }
    return check(row, page, input.decision)
  }
  function deactivate(file: string): Outcome {
    if (!storage.remove(file)) return { reason: 'unavailable' }
    parts.changed('')
    return { ok: true }
  }
  return { activate, status, deactivate, tick, catchUp }
}
