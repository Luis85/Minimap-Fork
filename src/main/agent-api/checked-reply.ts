import { AGENT_API_REASONS, type AgentOperation } from '../../shared/agent-api/define-operation'
import { refusalFields } from '../../shared/agent-api/refusal-detail'
import type { CallRefusal } from './operation-handler'

export type Refused = CallRefusal<string>
const isRefused = (answer: object): answer is Refused => 'reason' in answer

/** Die Einzelheit einer Ablehnung samt dem Abschnitt der Dokumentation, den die Operation dazu nennt. */
export function explained(operation: AgentOperation, input: unknown, refused: Refused) {
  const { reason, detail } = refused
  const docs = operation.docsFor?.(input, { reason, ...(detail?.path !== undefined && { path: detail.path }) })
  return docs === undefined ? detail : { ...detail, docs }
}

/** Nur Gründe des Vertrags erreichen den Aufrufer, keine fremden Einzelheiten aus dem Handler. */
export function checkedReply<T extends object>(
  operation: AgentOperation,
  input: unknown,
  answer: T | Refused
): T | Refused {
  if (!isRefused(answer)) return answer
  const { reason } = answer
  if (!Object.hasOwn(operation.reasons, reason) && !(AGENT_API_REASONS as readonly string[]).includes(reason))
    return { reason: 'operation-failed' }
  return refusalFields({ reason, detail: explained(operation, input, answer) })
}

/** Der Assistent kostet einen Lauf (write), speichert aber nichts und gibt Text aus der Umgebung zurück. */
export function needsReadCheck(operation: AgentOperation): boolean {
  return operation.effect === 'read' || operation.id === 'workflows.ask-assistant'
}
