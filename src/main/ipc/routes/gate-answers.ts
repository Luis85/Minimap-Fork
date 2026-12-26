/**
 * Einträge des Fensters, die ihre Operation am Tor fragen, ihre eigene Antwortform aber behalten (workflow-board/71):
 * So bleibt die Oberfläche, wie sie ist, und Fenster, CLI und Agenten rufen denselben Handler. Heraus kommt der Wert
 * oder ein eigener Grund der Operation. Alles andere (`operation-failed`, keine Umgebung) lehnt die Anfrage ab, so wie
 * vorher ein Wurf der Route.
 */
import type * as v from 'valibot'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import { operationRequest } from '../../../shared/contract/operation-request'
import { Failed } from '../../../shared/failure'
import type { WindowConnection } from '../../ports/connection'
import { askGate, type AgentOperationParts } from './agent-operations'

/** Ein eigener Grund; hat die Operation keinen, bleibt nur der Wert. */
type OwnReason<Op extends AgentCall> = [keyof Op['reasons'] & string] extends [never]
  ? never
  : { reason: keyof Op['reasons'] & string }

export function askOperation<Op extends AgentCall>(parts: AgentOperationParts, operation: Op) {
  const ask = askGate(parts, operationRequest(operation))
  return async (
    input: v.InferOutput<Op['input']>,
    sender: WindowConnection
  ): Promise<v.InferOutput<Op['output']> | OwnReason<Op>> => {
    const answer = await ask(input, sender)
    if (!('reason' in answer)) return answer.value
    if (Object.hasOwn(operation.reasons, answer.reason)) return { reason: answer.reason } as OwnReason<Op>
    throw new Failed('unexpected', answer.reason)
  }
}
