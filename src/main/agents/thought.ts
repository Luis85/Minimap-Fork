/**
 * Ein Gedanke (agents-actors-and-personas/71, E27, E41): ein Turn eines Anbieters in der Session des Chats. Hier
 * entstehen seine Eingabe und sein Zugang zur Agenten-API; ausgeführt wird er vom Port `AgentTurns`. Er liest nur
 * (`read-only`). Der Umzug an Harness und Session-Register folgt mit agents-actors-and-personas/78.
 */
import * as v from 'valibot'
import type { SessionServerCommand } from '../../shared/agent-api/session-server'
import { turnEventSchema, type TurnDecision, type TurnInput } from '../../shared/agent-provider'
import type { AgentFault } from '../../shared/contract/minimap-agents'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import { thoughtPrompt, type ThoughtTurn } from '../../shared/prompts/agent-thought'
import type { AgentTurns } from '../ports/agent-provider'
import type { Disposable } from '../ports/disposable'

/** So lange darf ein Gedanke dauern. */
const THOUGHT_MS = 10 * 60_000

/** Der Zugang der Session zur Agenten-API: der Server und seine Variablen, darunter `MINIMAP_AGENT_TOKEN`. */
export interface ThoughtAccess {
  readonly server: SessionServerCommand
  readonly variables: Readonly<Record<string, string>>
  /** Der Gedanke ist zu Ende: Das Token gilt nicht mehr. */
  end(): void
}

export interface AgentThoughts {
  /** Kann der Agent in dieser Umgebung gerade denken (Anbieter angemeldet und erlaubt)? Ohne Modellaufruf. */
  connected(environment: AbsolutePath): Promise<boolean>
  readonly turns: AgentTurns
  /** Hält die Session, solange der Gedanke läuft; `undefined`: Ein anderer Prozess schreibt in sie. */
  reserve(session: SessionId): Disposable | undefined
  /** Ohne Zugang (Schalter `mcpServerMinimap` aus, Ordner nicht offen) denkt der Agent ohne die Agenten-API. */
  access(session: { cwd: AbsolutePath; sessionId: SessionId; agentId: string }): ThoughtAccess | undefined
  promptText: PromptTextOf
}

export interface ThoughtRequest {
  readonly agentId: string
  readonly chat: string
  readonly effectId: string
  readonly environment: AbsolutePath
  readonly session: { readonly kind: 'new' | 'resume'; readonly id: SessionId }
  readonly message: string
  readonly view?: string | undefined
  /** Was im Chat vorher stand; nur für eine neue Session, eine fortgesetzte kennt es. */
  readonly history: readonly ThoughtTurn[]
}

export interface ThoughtEnd {
  answer?: string
  fault?: AgentFault
  /** Die Session danach; fehlt sie, beginnt der nächste Gedanke eine neue. */
  session?: SessionId
}

/** Nur eine Antwort an den Menschen zählt; an andere Agenten gibt dieser Agent nichts weiter. */
const answerOf = (decision: TurnDecision): Pick<ThoughtEnd, 'answer' | 'fault'> =>
  decision.kind === 'reply' || decision.kind === 'request_human'
    ? { answer: decision.body }
    : { fault: 'invalid-result' }

async function collect(turns: AgentTurns, input: TurnInput, signal: AbortSignal): Promise<ThoughtEnd> {
  let bound: SessionId | undefined = input.session.kind === 'resume' ? input.session.id : undefined
  let refused = false
  try {
    for await (const candidate of turns.startTurn(input, signal)) {
      const event = v.safeParse(turnEventSchema, candidate)
      if (!event.success) return { fault: 'invalid-result' }
      const { output } = event
      if (output.kind === 'session-bound') bound = output.sessionId
      if (output.kind === 'permission-required') refused = true
      if (output.kind !== 'result' && output.kind !== 'failure') continue
      const kept = output.sessionEnded || (output.kind === 'failure' && output.reason === 'session-not-found')
      const session = bound && !kept ? { session: bound } : {}
      if (output.kind === 'failure') return { fault: output.reason, ...session }
      return { ...(refused ? { fault: 'permission-required' as const } : answerOf(output.decision)), ...session }
    }
  } catch {
    // Der Prozess könnte begonnen haben: Der Ausgang ist unklar, und niemand wiederholt den Gedanken von selbst.
  }
  return { fault: 'unclear', ...(bound && { session: bound }) }
}

export async function runThought(
  thoughts: AgentThoughts,
  request: ThoughtRequest,
  { runId, now }: { runId: string; now: number },
  signal: AbortSignal
): Promise<ThoughtEnd> {
  const { agentId, environment: cwd, session } = request
  const lease = thoughts.reserve(session.id)
  if (!lease) return { fault: 'session-busy', ...(session.kind === 'resume' && { session: session.id }) }
  const access = thoughts.access({ cwd, sessionId: session.id, agentId })
  try {
    const input: TurnInput = {
      cwd,
      threadId: request.chat,
      agentId,
      deliveryId: request.effectId,
      runId,
      session: { ...session },
      prompt: thoughtPrompt(request, thoughts.promptText),
      capabilityProfile: 'read-only',
      deadline: now + THOUGHT_MS,
      ...(access && {
        agentApi: { server: { ...access.server, args: [...access.server.args] }, variables: access.variables }
      })
    }
    return await collect(thoughts.turns, input, signal)
  } finally {
    access?.end()
    lease.dispose()
  }
}
