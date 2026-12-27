import { knowsMessage, type AgentInput, type World } from '../../shared/agents/world'
import type { Due } from './waiting'

/** Der neue Baum entscheidet im selben Takt, der den überholten Plan zurücknimmt. */
export function reevaluate(world: World, { chat, effect }: Due): AgentInput | undefined {
  const { effectId, message } = effect
  const receipt = world.chats[chat]?.receipts[effectId]
  if (!receipt) return undefined
  if (receipt.state === 'sent') return { type: 'effect-ended', chat, effectId, reason: 'answer-unconfirmed' }
  return { type: 'effect-ended', chat, effectId, reconsider: message }
}

/** Erst in der Warteschlange prüfen: Ein anderer Takt kann inzwischen schon entschieden haben. */
export function pending(world: World, input: AgentInput, revision: string | undefined, deferred: boolean): boolean {
  const chat = world.chats[input.chat]
  if (input.type === 'effect-ended' && input.reconsider) {
    const receipt = chat?.receipts[input.effectId]
    return !!receipt && receipt.state === 'planned' && receipt.effect.revision !== revision
  }
  if (input.type === 'message') return !knowsMessage(world, input.chat, input.message)
  if (deferred) return !!chat?.thoughts.some((t) => t.effectId === input.effectId && !t.delivered)
  return true
}

export function* deferredThoughts(world: World): Generator<AgentInput> {
  for (const [chat, known] of Object.entries(world.chats)) {
    for (const thought of known.thoughts) {
      if (thought.state === 'ended' && !thought.delivered)
        yield { type: 'thought-ended', chat, effectId: thought.effectId }
    }
  }
}
