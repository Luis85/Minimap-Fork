/**
 * Stellt eine beschlossene Antwort im Chat zu (agents-actors-and-personas/71). Vor dem Versand steht ihr Text im Journal
 * (`begun`); jede Wiederholung geht mit demselben Schlüssel und Text hinaus, darum steht sie nie zweimal im Chat.
 *
 * Begann im Projekt gerade ein Commit, ist nicht zu sagen, ob sie ankam (AGENT-31): `waits` trägt dann den Text, mit dem
 * die Laufzeit bald noch einmal fragt (`runtime.ts`). Nur ein endgültiger Grund beendet die Zustellung.
 */
import type { ChatWorld, PlannedEffect } from '../../shared/agents/world'
import type { AbsolutePath } from '../../shared/brands'
import type { AgentFault, BrainStop } from '../../shared/contract/minimap-agents'
import type { AgentChats } from '../ports/agent-chats'
import { replyText } from './reply-text'

interface Delivering {
  chats: AgentChats | undefined
  root: AbsolutePath
  agentId: string
  chat: string
  /** Der Stand des Chats. */
  known: ChatWorld | undefined
  /** Warum der Agent gerade nicht denken kann, sonst nichts; nur eine Vorlage ohne Modell nennt es. */
  stop(): Promise<BrainStop | 'folder-missing' | undefined>
  /** Schreibt den Text ins Journal; `false`: Der Agent ruht, und nichts geht hinaus. */
  begun(text: string): Promise<boolean>
  /** Gehört die Adresse noch diesem Agenten und gilt seine Freigabe weiterhin? */
  live(): Promise<boolean>
}

/** `text`: Die Antwort war schon begonnen. Ohne Ergebnis ruht der Agent. */
export async function deliver(
  { chats, root, agentId, chat, known, stop, begun, live }: Delivering,
  effect: Extract<PlannedEffect, { kind: 'write-reply' }>,
  text?: string
): Promise<{ reason?: AgentFault } | { waits: string } | undefined> {
  const { effectId, message } = effect
  const body = text ?? replyText(known, effect, (await stop()) ?? effect.stop)
  const keyOf = (id: string) => `${agentId}/${id}`
  const earlier = Object.entries(known?.receipts ?? {}).flatMap(([id, { effect: one, state }]) =>
    one.kind === 'write-reply' && one.message === message && id !== effectId && state !== 'planned' ? [keyOf(id)] : []
  )
  if (text === undefined && !(await begun(body))) return undefined
  // Ist die Inbox inzwischen aus, wartet die Antwort, bis sie wieder an ist.
  if (!chats || !(await live())) return { waits: body }
  const written = await chats
    .reply(root, agentId, { chat, message, key: keyOf(effectId), text: body, earlier }, live)
    .catch(() => ({ reason: 'answer-unconfirmed' as const }))
  if (!('reason' in written)) return {}
  return written.reason === 'unavailable' ? { waits: body } : { reason: written.reason }
}
