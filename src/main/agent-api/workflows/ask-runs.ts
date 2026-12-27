/** Wie die Handler der Workflow-Läufe ihren Dienst fragen und seine Antwort in die Worte ihrer Operation bringen. */
import type { Caller } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import type { RunReason } from '../../../shared/contract/workflow-runs'
import { runRefusal } from '../../../shared/workflows/run-refusal'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { WorkflowRuns } from '../../ports/workflow-runs'

export interface WorkflowRunHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'workflowRuns'>>
}

/** Was jede Frage braucht: wer fragt, und das geprüfte Ziel. */
export type RunCall = { caller: Caller; scope: { environment: AbsolutePath } }

type Refusing<Reason extends string> = { readonly reasons: Readonly<Record<Reason, unknown>> }

const closed = { reason: 'environment-not-open' } as const

export function askRuns({ services }: WorkflowRunHandlerParts) {
  const ask = <T>({ caller, scope: { environment } }: RunCall, run: (runs: WorkflowRuns) => Promise<T>) =>
    services.use('workflowRuns', { caller, environment }, run)
  return {
    ask,
    /**
     * Für alles, wonach ein Auftrag beginnt: In einer Umgebung, die nicht offen ist, führte ihn niemand aus, und der Lauf
     * hielte sofort. Darum beginnt dort nichts.
     */
    askOpen: <T>(call: RunCall, run: (runs: WorkflowRuns) => Promise<T>) =>
      ask(call, async (runs) => (runs.isOpen() ? run(runs) : closed))
  }
}

/** Ein leerer Wert oder der Grund in den Worten der Operation. */
export const done = <Reason extends string>(
  operation: Refusing<Reason>,
  answer: { ok: true } | { reason: RunReason }
) => ('reason' in answer ? { reason: runRefusal(operation, answer.reason) } : { ok: true as const, value: {} })

/** Die Kennung des Laufs oder der Grund in den Worten der Operation. */
export const ran = <Reason extends string>(
  operation: Refusing<Reason>,
  answer: { runId: string } | { reason: RunReason }
) =>
  'reason' in answer
    ? { reason: runRefusal(operation, answer.reason) }
    : { ok: true as const, value: { runId: answer.runId } }
