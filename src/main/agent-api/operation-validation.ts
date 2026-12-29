/** Die Ein- und Ausgabe am Tor. Nur Angaben des Vertrags gelangen zum Handler und zurück. */
import * as v from 'valibot'
import { AGENT_API_REASONS, type AgentOperation } from '../../shared/agent-api/define-operation'
import { refusalFields } from '../../shared/agent-api/refusal-detail'
import { inputBreach } from '../../shared/interactions/reasons'
import type { CallRefusal } from './operation-handler'

type Refused = CallRefusal<string>
const isRefused = (answer: object): answer is Refused => 'reason' in answer

/** Die Einzelheit einer Ablehnung samt dem Abschnitt der Dokumentation, den die Operation dazu nennt. */
function explained(operation: AgentOperation, input: unknown, refused: Refused) {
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

/** Die geprüfte Eingabe oder der erste Verstoß mit Feld und Regel. */
export function checkedInput(operation: AgentOperation, given: unknown) {
  const input = v.safeParse(operation.input, given)
  if (!input.success) {
    const { path, rule } = inputBreach(input.issues)
    const refused = { reason: 'invalid-input', detail: { ...(path && { path }), ...(rule && { rule }) } }
    return refusalFields({ ...refused, detail: explained(operation, given, refused) })
  }
  return input
}
