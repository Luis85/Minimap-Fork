/** Wie die Erweiterung Checks die Operationen `workflows.*` am Tor fragt, im Namen eines Aufrufers oder als sie selbst. */
import * as v from 'valibot'
import { AGENT_API_REASONS, type AgentApiReason, type AgentCall } from '../../../../shared/agent-api/define-operation'
import type { AgentApiAnswer } from '../../../../shared/agent-api/mcp-face'
import type { CheckWorkflow } from '../../../../shared/checks/workflows'
import { contributedFile } from '../../../../shared/workflows/contributed'

type OwnReason<Op extends AgentCall> = keyof Op['reasons'] & string

export type AskWorkflows = <Op extends AgentCall>(
  operation: Op,
  input: v.InferInput<Op['input']>
) => Promise<{ value: v.InferOutput<Op['output']> } | { reason: OwnReason<Op> | AgentApiReason }>

/** Die Gründe der Operation und die des Tors kommen unverändert zurück. */
export function askWorkflows(
  call: (operation: string, input: unknown) => Promise<AgentApiAnswer> | undefined
): AskWorkflows {
  return async <Op extends AgentCall>(operation: Op, input: v.InferInput<Op['input']>) => {
    const answer = await call(operation.id, input)
    if (!answer) return { reason: 'operation-failed' as const }
    if ('reason' in answer) {
      const known = [...Object.keys(operation.reasons), ...AGENT_API_REASONS].includes(answer.reason)
      return { reason: known ? (answer.reason as OwnReason<Op> | AgentApiReason) : ('operation-failed' as const) }
    }
    const read = v.safeParse(operation.output, answer.value)
    return read.success ? { value: read.output } : { reason: 'operation-failed' as const }
  }
}

/** Unter diesen Angaben kennt die Bibliothek der Workflows den Check. */
export const versionOf = ({ definition: { id, version } }: CheckWorkflow) => ({
  ...{ id, version },
  file: contributedFile({ id, version })
})
