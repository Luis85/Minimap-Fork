import type { InboxMessage } from '../../../shared/agent-inbox/model'
import type { AgentProfile } from '../../../shared/agent-profiles/model'

/** Die Auswahl und das Anwenden prüfen dieselben Empfänger aus dem aktuellen Stand. */
export function jobTargets(message: InboxMessage, profiles: readonly AgentProfile[]) {
  const { from, to } = message
  const sender = profiles.find((agent) => 'agent:' + agent.id === from)
  const allowed = from === 'human:owner' ? undefined : new Set(sender?.allowedTargets)
  return profiles.filter((agent) => {
    const id = 'agent:' + agent.id
    if (to.includes(id) || id === from) return false
    if (agent.activation === 'disabled' && agent.provider !== 'mailbox') return false
    return !allowed || allowed.has(id)
  })
}
