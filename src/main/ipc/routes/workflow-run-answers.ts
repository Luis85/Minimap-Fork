/**
 * Eine Operation der Workflow-Läufe für ein Fenster (workflow-board/89, 90): ihr Wert, oder der Grund in den Worten der Läufe
 * (`RunReason`), die die Oberfläche kennt.
 */
import type * as v from 'valibot'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type { RunReason } from '../../../shared/contract/workflow-runs'
import { runReasonOf } from '../../../shared/workflows/run-refusal'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askOperation } from './gate-answers'

export function askAboutRuns<Op extends AgentCall>(operations: AgentOperationParts, operation: Op) {
  const ask = askOperation(operations, operation)
  return async (
    input: v.InferOutput<Op['input']>,
    sender: WindowConnection
  ): Promise<v.InferOutput<Op['output']> | { reason: RunReason }> => {
    const answer = (await ask(input, sender)) as v.InferOutput<Op['output']> | { reason: string }
    if (typeof answer === 'object' && answer !== null && 'reason' in answer)
      return { reason: runReasonOf(String(answer.reason)) }
    return answer as v.InferOutput<Op['output']>
  }
}

/** Dasselbe für eine Operation ohne eigenen Wert: `ok` oder der Grund. */
export function askWhetherDone<Op extends AgentCall>(operations: AgentOperationParts, operation: Op) {
  const ask = askAboutRuns(operations, operation)
  return async (
    input: v.InferOutput<Op['input']>,
    sender: WindowConnection
  ): Promise<(v.InferOutput<Op['output']> & { ok: true }) | { reason: RunReason }> => {
    const answer = await ask(input, sender)
    const refused = answer as { reason?: RunReason }
    return refused.reason
      ? { reason: refused.reason }
      : { ...(answer as v.InferOutput<Op['output']> & object), ok: true }
  }
}
