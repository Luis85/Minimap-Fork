import * as v from 'valibot'
import type { RunReason, ServiceTestStart } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { WorkflowNode } from '../../../shared/workflows/model'
import { serviceInputs } from '../../../shared/workflows/service'
import { taskSettingsSchema } from '../../../shared/workflows/settings'
import type { createWorkflowLibrary } from '../library'
import type { createWorkflowPolicy } from '../policy'
import type { createWorkflowRuns } from '../runs'
import { sensitive, type Change, type ContainsSecret } from '../runs/storage'
import { testGraph } from '../runs/service-test'

interface Parts {
  preview: (version: {
    id: string
    version: string
    file: string
  }) => Promise<{ plan: EffectPlan } | { reason: RunReason }>
  library: Pick<ReturnType<typeof createWorkflowLibrary>, 'version'>
  policy: ReturnType<typeof createWorkflowPolicy>
  runs: ReturnType<typeof createWorkflowRuns>
  /** Legt den Lauf an, wenn der Monitor nach allem Warten noch gilt (`begin` in `./index.ts`). */
  begin: (create: () => Change) => { runId: string } | { reason: RunReason }
  containsSecret: ContainsSecret
}
function checkedInputs(node: WorkflowNode, values: ServiceTestStart['run']['values']) {
  const read = v.safeParse(taskSettingsSchema, node.settings ?? {})
  if (!read.success || read.output.taskList.length) return false
  const keys = new Set(read.output.inputs.map((field) => field.binding ?? field.name))
  return Object.keys(values).every((key) => keys.has(key)) && !!serviceInputs(node, values)
}
/** Der Plan nur dieses Schritts; ohne Rechte gibt es keinen Probelauf. */
export function testPlan(plan: EffectPlan, nodeId: string): EffectPlan | undefined {
  const permissions = plan.permissions
    .filter((p) => p.nodeIds.includes(nodeId))
    .map((p) => ({ ...p, nodeIds: [nodeId] }))
  return permissions.length ? { ...plan, permissions } : undefined
}

export function createServiceTests(parts: Parts) {
  return async function testService(input: ServiceTestStart): Promise<{ runId: string } | { reason: RunReason }> {
    if (!input.confirmed) return { reason: 'denied' }
    const { nodeId, run, runId } = input
    const { id, version, file } = run.plan
    const ready = await parts.preview({ id, version, file })
    if ('reason' in ready) return ready
    const plan = testPlan(ready.plan, nodeId)
    if (!plan || !parts.policy.granted(plan, runId)) return { reason: 'denied' }
    const doc = await parts.library.version({ id, version })
    if ('reason' in doc || doc.file !== file) return { reason: 'changed' }
    const node = doc.definition.nodes.find((n) => n.id === nodeId)
    if (!node || !testGraph(doc.definition, nodeId)) return { reason: 'invalidDefinition' }
    if (!checkedInputs(node, run.values)) return { reason: 'inputs' }
    if (sensitive(run.values, parts.containsSecret)) return { reason: 'sensitive' }
    return parts.begin(() => parts.runs.test(doc.definition, runId, nodeId, run.values, plan))
  }
}
