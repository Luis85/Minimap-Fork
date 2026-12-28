/** Zwei Kanäle für Katalogaufrufe des Fensters. Die Trennung hält die Regel „Komponenten lesen nur“
 * aufrecht. Die Operation liefert Eingabe und Antwort, die Verbindung den Aufrufer. */
import * as v from 'valibot'
import type { AgentCall } from '../agent-api/define-operation'
import { windowReads, windowWrites } from '../agent-api/window-calls'
import { request } from './define'
import { operationRequest } from './operation-request'

function calls<Op extends AgentCall>(effect: 'read' | 'write', operations: readonly Op[]) {
  const inputs = operations.map((op) => {
    if (op.effect !== effect) throw new Error(op.id)
    return v.object({ operation: v.literal<Op['id']>(op.id), input: op.input })
  })
  const outputs = operations.map((op) => operationRequest(op).output)
  return request('operation-calls.' + effect, {
    in: v.variant('operation', inputs),
    out: v.union(outputs),
    ...(effect === 'read' && { reads: true as const })
  })
}

export const operationCalls = {
  read: calls('read', windowReads),
  write: calls('write', windowWrites)
}
