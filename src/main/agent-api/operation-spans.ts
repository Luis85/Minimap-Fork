/** Laufzeit des Zugangs und der zugelassenen Handler, ohne Argumente, Antworten oder Fehlermeldungen. */
import type { Caller } from '../../shared/agent-api/caller'
import { AGENT_API_VERSION, reasonClass, type AgentOperation } from '../../shared/agent-api/define-operation'
import type { AbsolutePath } from '../../shared/brands'
import type { RuntimeSpans } from '../ports/runtime-spans'

interface Scope {
  caller: Caller
  environment?: AbsolutePath | undefined
  parentId?: string | undefined
}

export function operationSpans(runtimeSpans?: RuntimeSpans) {
  return async function measure<Answer extends object>(
    kind: 'agent-api' | 'operation',
    operation: AgentOperation,
    { caller, environment = caller.environment, parentId }: Scope,
    read: (spanId?: string) => Answer | Promise<Answer>
  ): Promise<Answer> {
    const { id } = operation
    // Selbstbeobachtung würde den gerade gelesenen Bestand und seine Katalogabfragen verändern.
    if (!environment || !runtimeSpans || id.startsWith('analytics.') || id.startsWith('catalog.')) return read()
    const agent = caller.kind === 'minimap-agent' ? caller : undefined
    const span = runtimeSpans.start(environment, {
      kind,
      operation: id,
      apiVersion: AGENT_API_VERSION,
      parentId: environment === caller.environment ? parentId : undefined,
      provider: agent?.run?.provider,
      sessionId: agent?.sessionId,
      runId: agent?.run?.runId
    })
    try {
      const answer = await read(span.id)
      const reason = 'reason' in answer && typeof answer.reason === 'string' ? answer.reason : undefined
      span.finish(reason === undefined ? undefined : reasonClass([operation], reason))
      return answer
    } catch (error) {
      span.finish('failed')
      throw error
    }
  }
}
