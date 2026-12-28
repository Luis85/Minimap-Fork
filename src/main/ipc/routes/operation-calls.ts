/** Die gemeinsamen Aufrufkanäle des Fensters binden jede Eingabe an die gewählte Katalogoperation. */
import type * as v from 'valibot'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import { windowReads, windowWrites } from '../../../shared/agent-api/window-calls'
import { operationCalls } from '../../../shared/contract/operation-calls'
import { operationRequest } from '../../../shared/contract/operation-request'
import type { WindowConnection } from '../../ports/connection'
import type { AppRouter } from '../sender'
import { askGate, type AgentOperationParts } from './agent-operations'

function bind<Op extends AgentCall>(parts: AgentOperationParts, operations: readonly Op[]) {
  return async (
    { operation, input }: { operation: Op['id']; input: v.InferOutput<Op['input']> },
    sender: WindowConnection
  ) => {
    const target = operations.find(({ id }) => id === operation)
    if (!target) return { reason: 'unknown-operation' } as const
    return askGate<Op>(parts, operationRequest(target))(input, sender)
  }
}

export function routeOperationCalls(router: AppRouter, parts: AgentOperationParts) {
  return router.area(operationCalls, { read: bind(parts, windowReads), write: bind(parts, windowWrites) })
}
