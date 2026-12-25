/**
 * Der Stand eines Minimap-Agenten je Nachricht für den Chat (agents-actors-and-personas/71, REL-4), in den Wörtern
 * einer Zustellung. Die Angaben kommen aus seiner Laufzeit (`AgentOverview.work`). Rein.
 */
import type { DeliveryStatus } from '../../../shared/agent-inbox/delivery'
import type { InboxMessage } from '../../../shared/agent-inbox/model'
import { INBOX_OWNER } from '../../../shared/agent-inbox/questions'
import type {
  AgentFault,
  AgentHalt,
  AgentOverview,
  AgentStatus,
  AgentWork
} from '../../../shared/contract/minimap-agents'

/** Eine Zeile unter der Nachricht: welcher Agent, sein Stand und beim Fehlschlag der Grund. */
export interface AgentWorkLine {
  key: string
  agent: string
  name: string
  message: string
  status: DeliveryStatus
  fault?: AgentFault | undefined
  /** Der Agent ruht, darum bleibt die Nachricht liegen. */
  held?: AgentStatus
  /** Die Inbox hält den Agenten an, darum wartet die Nachricht. */
  halted?: AgentHalt
}

type ChatMessage = Pick<InboxMessage, 'id' | 'from' | 'to' | 'replyTo'>

/** In diesem Stand liest der Agent keine Nachricht: Ohne Wort im Chat sähe sie wie verloren aus. */
const HELD: readonly AgentStatus[] = ['behavior-invalid', 'inactive', 'journal-unavailable']

export const isOpenWork = ({ state }: AgentWork): boolean => state === 'running' || state === 'queued'

/** Die Zeilen eines Chats in der Reihenfolge seiner Nachrichten; Beantwortetes ohne Fehlschlag hat keine. */
export function agentWorkLines(
  { id: chat, messages }: { id: string; messages: readonly ChatMessage[] },
  agents: readonly AgentOverview[]
): AgentWorkLine[] {
  return messages.flatMap((message) =>
    agents.flatMap((agent): AgentWorkLine[] => {
      const address = `agent:${agent.id}`
      if (message.from !== INBOX_OWNER || !message.to.includes(address)) return []
      const line = { key: `${agent.id}/${message.id}`, agent: agent.id, name: agent.name, message: message.id }
      const work = agent.work?.find((entry) => entry.chat === chat && entry.message === message.id)
      const answered = messages.some(({ from, replyTo }) => from === address && replyTo === message.id)
      if (agent.halted && (work ? work.state === 'queued' : !answered))
        return [{ ...line, status: 'blocked', halted: agent.halted }]
      if (work) return [{ ...line, status: work.state, fault: work.fault }]
      return HELD.includes(agent.status) && !answered ? [{ ...line, status: 'blocked', held: agent.status }] : []
    })
  )
}
