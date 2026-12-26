/**
 * Einträge des Fensters, die ihre Operation am Tor fragen, ihre eigene Antwortform aber behalten (workflow-board/71):
 * So bleibt die Oberfläche, wie sie ist, und Fenster, CLI und Agenten rufen denselben Handler. Heraus kommt der Wert
 * oder ein eigener Grund der Operation. Alles andere (`operation-failed`, keine Umgebung) lehnt die Anfrage ab, so wie
 * vorher ein Wurf der Route.
 */
import * as v from 'valibot'
import type { AgentCall, AgentStream } from '../../../shared/agent-api/define-operation'
import { operationRequest } from '../../../shared/contract/operation-request'
import { Failed } from '../../../shared/failure'
import type { WindowConnection } from '../../ports/connection'
import { askAsWindow, askGate, snapshotAsWindow, type AgentOperationParts } from './agent-operations'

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

/**
 * Wie `askOperation`, dazu mit der Einzelheit eines Grundes: `field` ist der JSON-Pointer auf das Feld der Eingabe, das er
 * meint (workflow-board/73). `outside-scope` kommt hier ebenfalls als Grund heraus.
 */
export function askWithField<Op extends AgentCall>(parts: AgentOperationParts, operation: Op) {
  type Reason = (keyof Op['reasons'] & string) | 'outside-scope'
  return async (
    input: v.InferOutput<Op['input']>,
    sender: WindowConnection
  ): Promise<v.InferOutput<Op['output']> | { reason: Reason; field: string | undefined }> => {
    const answer = await askAsWindow(parts, operation.id, input, sender)
    if ('reason' in answer) {
      const own = answer.reason === 'outside-scope' || Object.hasOwn(operation.reasons, answer.reason)
      if (own) return { reason: answer.reason as Reason, field: answer.detail?.path }
      throw new Failed('unexpected', answer.reason)
    }
    const read = v.safeParse(operation.output, answer.value)
    if (read.success) return read.output
    throw new Failed('unexpected', 'operation-failed')
  }
}

/**
 * Der Stand eines Stroms für einen Eintrag, der ihn mit einer Anfrage liest (workflow-board/88): das erste Element, danach
 * ist er abbestellt. Ein Grund lehnt die Anfrage ab.
 */
export function askSnapshot<Op extends AgentStream>(parts: AgentOperationParts, operation: Op) {
  return async (input: v.InferInput<Op['input']>, sender: WindowConnection): Promise<v.InferOutput<Op['snapshot']>> => {
    const answer = await snapshotAsWindow(parts, operation.id, input, sender)
    if ('reason' in answer) throw new Failed('unexpected', answer.reason)
    return answer.snapshot as v.InferOutput<Op['snapshot']>
  }
}
