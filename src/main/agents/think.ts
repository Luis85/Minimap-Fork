/**
 * Führt einen beschlossenen Gedanken aus (agents-actors-and-personas/71): in der Session des Chats, wenn sie in
 * derselben Umgebung begann, sonst in einer neuen. Vor jedem Turn steht sein Beginn im Journal (`begun`). Den Turn
 * selbst führt `thought.ts` aus, das Ergebnis nimmt die Laufzeit (`runtime.ts`).
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { ChatWorld, PlannedEffect } from '../../shared/agents/world'
import { runThought, type AgentThoughts, type ThoughtEnd } from './thought'

interface ThoughtSession {
  kind: 'new' | 'resume'
  id: SessionId
}

interface Thinking {
  thoughts: AgentThoughts
  agentId: string
  chat: string
  /** Der Stand des Chats, jeweils der neueste. */
  known(): ChatWorld | undefined
  /** Schreibt den Beginn ins Journal; `false`: Der Agent ruht, und nichts beginnt. */
  begun(session: { id: SessionId; environment: AbsolutePath }): Promise<boolean>
  now(): number
  uuid(): string
}

/** Das Ende mit der Umgebung, in der die Session liegt; `undefined`: Er begann nicht. */
export async function think(
  { thoughts, agentId, chat, known, begun, now, uuid }: Thinking,
  { effectId, message: about, view }: Extract<PlannedEffect, { kind: 'start-thought' }>,
  signal: AbortSignal
): Promise<(ThoughtEnd & { environment: AbsolutePath }) | undefined> {
  const message = known()?.messages.find(({ id }) => id === about)
  if (!message) return undefined
  const { text } = message
  const environment = message.environment as AbsolutePath
  const last = known()?.session
  const resumed = last?.environment === environment ? last.id : undefined

  async function attempt(session: ThoughtSession): Promise<ThoughtEnd | undefined> {
    if (!(await begun({ id: session.id, environment }))) return undefined
    // Gestoppt, bevor der Anbieter begann: Er wird gar nicht erst gerufen.
    if (signal.aborted) return { fault: 'canceled', ...(session.kind === 'resume' && { session: session.id }) }
    const earlier = known()?.messages.filter(({ id, reply }) => id !== about && reply) ?? []
    const request = {
      ...{ agentId, chat, effectId, environment, session, view, message: text },
      history: session.kind === 'new' ? earlier.slice(-10).map((one) => ({ message: one.text, reply: one.reply })) : []
    }
    return runThought(thoughts, request, { runId: uuid(), now: now() }, signal)
  }

  const fresh = (): ThoughtSession => ({ kind: 'new', id: uuid() as SessionId })
  let end = await attempt(resumed ? { kind: 'resume', id: resumed } : fresh())
  // Die Session gibt es nicht mehr: Der Gedanke begann nie, er beginnt einmal in einer neuen.
  if (resumed && end?.fault === 'session-not-found') end = await attempt(fresh())
  return end && { ...end, environment }
}
