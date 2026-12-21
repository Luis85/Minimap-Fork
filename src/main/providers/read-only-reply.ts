import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import type { AgentProvider, AgentTurns } from '../ports/agent-provider'
import { turnEventSchema, type TurnEvent, type TurnInput } from '../../shared/agent-provider'
import { sessionIdFrom, type AbsolutePath, type SessionId } from '../../shared/brands'
import { guardText, type GuardRules } from '../../shared/prompts/guards'
import { hasCredentials } from '../../shared/util/credentials'
export interface ReplyPorts {
  provider: Pick<AgentProvider, 'authStatus' | 'turns'> | undefined
  lease<T>(sessionId: SessionId, work: () => Promise<T>): Promise<T | undefined>
}
const invalid = { reason: 'invalid' } as const
const denied = { reason: 'denied' } as const
const cancelled = { reason: 'cancelled' } as const
const failed = { reason: 'failed' } as const
/**
 * Schutzsatz der Prompts nur lesender Antworten (Studio, Workflow-Assistent; cli-aufrufe/22): 60 000 UTF-8-Bytes wie
 * bisher, darüber `too-large`; der Anbieter ergänzt vor der Grenze von 64 KiB noch seinen Kontext.
 */
const REPLY_RULES: GuardRules = { limit: 60000, unit: 'bytes', overflow: 'refuse', controls: 'refuse' }
function acceptEvent(event: TurnEvent, bound: boolean, id: SessionId) {
  switch (event.kind) {
    case 'session-bound':
      return !bound && event.sessionId === id ? true : invalid
    case 'permission-required':
      return denied
    case 'failure':
      return failed
    case 'result':
      return bound && event.decision.kind === 'reply' ? { body: event.decision.body } : invalid
    case 'started':
    case 'usage':
    case 'text-delta':
      return bound
  }
}

async function reply(turns: AgentTurns, input: TurnInput, signal: AbortSignal) {
  let bound = false
  for await (const raw of turns.startTurn(input, signal)) {
    if (signal.aborted) return cancelled
    const result = v.safeParse(turnEventSchema, raw)
    if (!result.success) return invalid
    const accepted = acceptEvent(result.output, bound, input.session.id)
    if (typeof accepted !== 'boolean') return accepted
    bound = accepted
  }
  return failed
}

async function turn(
  ports: ReplyPorts,
  environment: AbsolutePath,
  agentId: string,
  prompt: string,
  signal: AbortSignal,
  allow?: () => Promise<boolean>
) {
  const provider = ports.provider
  const turns = provider?.turns
  if (!provider || !turns) return { reason: 'unavailable' } as const
  if (allow && !(await allow())) return denied
  if (signal.aborted) return cancelled
  if ((await provider.authStatus()) !== 'signed-in') return { reason: 'auth' } as const
  const id = sessionIdFrom(randomUUID())
  if (!id || signal.aborted) return cancelled
  const input: TurnInput = {
    cwd: environment,
    threadId: id,
    agentId,
    deliveryId: id,
    runId: id,
    session: { kind: 'new', id },
    prompt,
    capabilityProfile: 'read-only',
    deadline: Date.now() + 120000
  }
  const response = await ports.lease(id, () => reply(turns, input, signal))
  if (!response || signal.aborted) return cancelled
  if ('reason' in response) return response
  if (hasCredentials(response.body)) return { reason: 'sensitive' } as const
  return response
}

export async function readOnlyReply(
  ports: ReplyPorts,
  environment: AbsolutePath,
  agentId: string,
  prompt: string,
  signal: AbortSignal,
  allow?: () => Promise<boolean>
) {
  const guarded = guardText(prompt, REPLY_RULES)
  // Was der Schutzsatz abweist (`too-large` und die übrigen Gründe), heißt für die Aufrufer wie bisher `invalid`.
  if ('reason' in guarded) return invalid
  if (hasCredentials(guarded.text)) return { reason: 'sensitive' } as const
  try {
    return await turn(ports, environment, agentId, guarded.text, signal, allow)
  } catch {
    return signal.aborted ? cancelled : failed
  }
}
