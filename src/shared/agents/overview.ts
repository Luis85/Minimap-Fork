/**
 * Der Status eines Agenten als Wort (agents-actors-and-personas/71, E152): aus seinem Weltbild und dem, was die
 * Laufzeit über ihn weiß. Rein.
 */
import type { AgentFault, AgentStatus } from '../contract/minimap-agents'
import type { World } from './world'

/** Was vor dem Weltbild zählt: warum der Agent gar nicht taktet. */
export type Hold = 'behavior-invalid' | 'inactive' | 'journal-unavailable'

export function agentStatus(world: World, hold?: Hold): { status: AgentStatus; fault?: AgentFault } {
  if (hold) return { status: hold }
  const thinks = Object.values(world.chats).some((chat) => chat.thoughts.some(({ state }) => state === 'running'))
  if (thinks) return { status: 'thinking' }
  if (!world.fault) return { status: 'waiting' }
  const { kind, reason } = world.fault
  return { status: kind === 'brain' ? 'brain-failed' : 'delivery-failed', fault: reason }
}
