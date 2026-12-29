/** Die Eingabe am Tor: Nur Angaben des Vertrags gelangen zum Handler. */
import * as v from 'valibot'
import type { AgentOperation } from '../../shared/agent-api/define-operation'
import { refusalFields } from '../../shared/agent-api/refusal-detail'
import { inputBreach } from '../../shared/interactions/reasons'
import { explained } from './checked-reply'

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
