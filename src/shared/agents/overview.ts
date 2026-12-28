/**
 * Der Status eines Agenten als Wort (agents-actors-and-personas/71, E152): aus seinem Weltbild und dem, was die
 * Laufzeit über ihn weiß. Rein.
 */
import {
  MAX_AGENT_WORK,
  type AgentFault,
  type AgentHalt,
  type AgentStatus,
  type AgentWork
} from '../contract/minimap-agents'
import { faultOf, type ChatWorld, type World } from './world'

/** Was vor dem Weltbild zählt: warum der Agent gar nicht taktet. */
export type Hold = 'behavior-invalid' | 'inactive' | 'journal-unavailable'

/** Eine Wirkung, die beschlossen ist und nicht läuft, etwa ein Gedanke in einer pausierten Inbox (Laufzeit). */
type Rests = (chat: string, effectId: string) => boolean
const never: Rests = () => false

/** `halted`: Die Inbox hält den Agenten an. Was schon läuft, geht zu Ende und zählt bis dahin mehr. */
export function agentStatus(
  world: World,
  hold?: Hold,
  rests = never,
  halted?: AgentHalt
): { status: AgentStatus; fault?: AgentFault } {
  if (hold) return { status: hold }
  const thinks = Object.entries(world.chats).some(([name, chat]) =>
    chat.thoughts.some(({ state, effectId }) => state === 'running' && !rests(name, effectId))
  )
  if (thinks) return { status: 'thinking' }
  if (halted) return { status: 'halted' }
  // Der Nutzer hat gestoppt, oder der Ordner der Nachricht ist gelöscht; beides ist kein Ausfall des Anbieters.
  if (world.fault?.reason === 'canceled' || world.fault?.reason === 'folder-missing') return { status: 'waiting' }
  if (!world.fault) return { status: 'waiting' }
  const { kind, reason } = world.fault
  return { status: kind === 'brain' ? 'brain-failed' : 'delivery-failed', fault: reason }
}

type Message = ChatWorld['messages'][number]

function workOf(
  chat: ChatWorld,
  message: Pick<Message, 'id' | 'state'>,
  rests: (effectId: string) => boolean
): Pick<AgentWork, 'state' | 'fault'> | undefined {
  const { id, state } = message
  const fault = faultOf(chat, message)
  if (state === 'undelivered') return { state: 'failed', ...(fault && { fault }) }
  const thought = chat.thoughts.findLast((entry) => entry.message === id)
  if (thought?.state === 'running') return { state: rests(thought.effectId) ? 'queued' : 'running' }
  if (fault) return fault === 'canceled' ? { state: 'canceled' } : { state: 'failed', fault }
  const waits = Object.values(chat.receipts).some(({ effect }) => effect.message === id && rests(effect.effectId))
  return state === 'unanswered' || state === 'in-thought' || waits ? { state: 'queued' } : undefined
}

/** Nachrichten, von denen das gekürzte Journal nur noch Kennung und Grund hält, die ältesten zuerst. */
function forgotten({ messages, undelivered, faults }: ChatWorld): Pick<Message, 'id' | 'state'>[] {
  const known = new Set(messages.map(({ id }) => id))
  const open = new Set(undelivered)
  const reasoned = new Set(faults.map(({ message }) => message))
  // Ohne Grund steht eine Kennung nur aus einem Journal, das noch keine Gründe behielt, oder als eine der ältesten da.
  return [...undelivered.filter((id) => !reasoned.has(id)), ...reasoned]
    .filter((id) => !known.has(id))
    .map((id) => ({ id, state: open.has(id) ? 'undelivered' : 'answered' }))
}

/**
 * Der Stand je Nachricht für den Chat (REL-4): was wartet, woran der Agent denkt und was scheiterte; Beantwortetes
 * fehlt. Offenes steht vorn, damit die Grenze des Vertrags nur alte Fehlschläge abschneidet. Ohne lesbares Journal
 * bliebe ein Gedanke für immer laufend: Dann gibt es keinen Stand, und der Status des Agenten nennt den Grund.
 */
export function agentWork(world: World, hold?: Hold, rests = never): AgentWork[] {
  if (hold === 'journal-unavailable') return []
  const all = Object.entries(world.chats).flatMap(([chat, known]) =>
    [...forgotten(known), ...known.messages].flatMap((message) => {
      const work = workOf(known, message, (effectId) => rests(chat, effectId))
      return work ? [{ chat, message: message.id, ...work }] : []
    })
  )
  const open = all.filter(({ state }) => state === 'running' || state === 'queued')
  const ended = all.filter((work) => !open.includes(work)).toReversed()
  return [...open, ...ended].slice(0, MAX_AGENT_WORK)
}
