/** Eine Operation des Katalogs nach ihrer Kennung, für die Zeilen der Probe (agenten-zugriff/65). */
import { AGENT_OPERATIONS } from '../../src/shared/agent-api/catalog'
import { findOperation, type AgentOperation } from '../../src/shared/agent-api/define-operation'

export function catalogue(id: string): AgentOperation {
  const found = findOperation(AGENT_OPERATIONS, id)
  if (!found) throw new Error(`Operation fehlt: ${id}`)
  return found
}
