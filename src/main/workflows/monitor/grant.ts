/**
 * Was ein Mensch einem Workflow erteilt (workflow-board/89, E123): die Rechte einer Fassung, die eines Probelaufs oder die
 * Zustimmung für einen Eingreifer. Kein Lauf startet hier, und keiner geht weiter; das tun die Aufrufe danach.
 */
import type { CalledWorkflow, RunGrant } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { createInterceptors } from '../intercept/registry'
import type { createWorkflowPolicy } from '../policy'
import type { createWorkflowRuns } from '../runs'
import type { createConsent, Refusal } from './consent'
import { testPlan } from './service-tests'

interface Parts {
  environment: string
  preview(version: {
    id: string
    version: string
    file: string
  }): Promise<{ plan: EffectPlan; calls: CalledWorkflow[] } | Refusal>
  consent: Pick<ReturnType<typeof createConsent>, 'approve'>
  policy: Pick<ReturnType<typeof createWorkflowPolicy>, 'approve'>
  runs: Pick<ReturnType<typeof createWorkflowRuns>, 'get'>
  interceptors?: Pick<ReturnType<typeof createInterceptors>, 'list'> | undefined
}
type Granted = { ok: true; runId?: string } | Refusal

export function createGrants({ environment, preview, consent, policy, runs, interceptors }: Parts) {
  async function version(input: Extract<RunGrant, { kind: 'version' }>): Promise<Granted> {
    const live = await preview(input)
    if ('reason' in live) return live
    if (!live.plan.permissions.every(({ key }) => input.keys.includes(key))) return { reason: 'denied' }
    return consent.approve(live.plan, live.calls, input)
  }

  /** Nur die Rechte dieses Schritts, und nur für den Lauf mit der Kennung, die hier entsteht. */
  async function serviceTest({ nodeId, keys, ...of }: Extract<RunGrant, { kind: 'service-test' }>): Promise<Granted> {
    const live = await preview(of)
    if ('reason' in live) return live
    const plan = testPlan(live.plan, nodeId)
    const own = plan?.permissions.map(({ key }) => key) ?? []
    if (!plan || own.length !== keys.length || !own.every((key) => keys.includes(key))) return { reason: 'denied' }
    const runId = crypto.randomUUID()
    const granted = await policy.approve(plan, keys, runId)
    return 'reason' in granted ? granted : { ok: true, runId }
  }

  /** Nur für den Eingreifer, der den Lauf gerade anhält, weil ihm eine Zustimmung fehlt. */
  function interceptor(input: Extract<RunGrant, { kind: 'interceptor' }>): Granted {
    const { runId, sequence, interceptor: id } = input
    const current = runs.get(runId)
    if ('reason' in current) return current
    const last = current.run.checkpoints.at(-1)
    if (last?.sequence !== sequence) return { reason: 'conflict' }
    const failed = last.interventions?.findLast((item) => item.result === 'failed')
    if (failed?.failure !== 'permission' || failed.interceptor !== id) return { reason: 'denied' }
    const check = interceptors?.list(failed.task ? 'task' : 'run', environment).find((item) => item.id === id)
    if (!check?.authorize) return { reason: 'denied' }
    // Nach einem Hostwechsel fehlt die Anfrage. Die neue Prüfung hält dann erneut zur Zustimmung an.
    check.authorize(environment, runId)
    return { ok: true }
  }

  return async (input: RunGrant): Promise<Granted> => {
    if (input.kind === 'version') return version(input)
    return input.kind === 'service-test' ? serviceTest(input) : interceptor(input)
  }
}
