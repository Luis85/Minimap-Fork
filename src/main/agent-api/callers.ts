/**
 * Den Aufrufer erkennen (agenten-zugriff/15, Spec „Aufrufer“): aus dem Token je Session ein `minimap-agent`, aus
 * einem Client-Token ein `external`. Das Token des Rechners hat der Endpunkt schon geprüft; es allein ergibt nie
 * einen Aufrufer. CLI (Ticket 16), stdio-MCP und HTTP-MCP legen dieselben Tokens vor und bekommen so denselben
 * Aufrufer.
 *
 * Vorrang: Liegt ein Token je Session vor, entscheidet es allein; ein ungültiges ergibt keinen Aufrufer, auch wenn
 * daneben ein Client-Token liegt. Ein leerer oder unerweiterter Wert (`${MINIMAP_AGENT_TOKEN}`) zählt wie keiner.
 *
 * Die Umgebung kommt aus dem Token: beim Token je Session aus dem Start der Session, beim Client-Token aus dem
 * Anlegen. `X-Minimap-Folder` ändert sie nicht. Der Grund ist `no-caller`, oder `access-revoked` für ein Token je
 * Session, dessen Session endete oder wechselte (agenten-zugriff/11); kein Token und kein Hash erscheint in dem, was
 * hier herauskommt. Der Halt eines Tokens mit Bereich (`hold`, agenten-zugriff/25) kommt mit; das Tor prüft ihn.
 */
import { type PresentedTokens, presentedToken, SESSION_AGENT_ID } from '../../shared/agent-api/caller-tokens'
import type { AgentId, Caller } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import type { McpToolAsker } from '../ports/mcp-endpoint'
import type { ClientTokens } from './callers-client-tokens'
import type { SessionTokens } from './callers-session-tokens'
import type { AgentApiGate, CallerOf, NoCaller, RecognizedCaller } from './gate'

type MinimapAgent = Extract<Caller, { kind: 'minimap-agent' }>

export { tokensFromEnvironment, type PresentedTokens } from '../../shared/agent-api/caller-tokens'

interface CallerParts {
  sessions: Pick<SessionTokens, 'recognize' | 'ended'>
  clients: Pick<ClientTokens, 'recognize'>
}

const noCaller = { reason: 'no-caller' } as const
const revoked = { reason: 'access-revoked' } as const

/** Der Aufrufer zu den vorgelegten Tokens; `connection` nennt den Weg (`cli`, `mcp:<Sitzung>`), nie ein Geheimnis. */
export function callerOfTokens(
  parts: CallerParts,
  presented: PresentedTokens,
  connection: string
): RecognizedCaller | NoCaller {
  const agentToken = presentedToken(presented.agentToken)
  if (agentToken !== undefined) {
    const session = parts.sessions.recognize(agentToken)
    if (!session) return parts.sessions.ended(agentToken) ? revoked : noCaller
    return {
      ...minimapAgentCaller(session.agentId, session.environment, session.agentRevision),
      ...(session.sessionId !== undefined && { sessionId: session.sessionId }),
      ...(session.run && { run: session.run }),
      ...(session.hold.thought && { thought: true }),
      hold: session.hold
    }
  }
  const clientToken = presentedToken(presented.clientToken)
  const client = clientToken === undefined ? undefined : parts.clients.recognize(clientToken)
  if (!client) return noCaller
  return { kind: 'external', client: client.clientId, connection, environment: client.environment }
}

/** Der Weg eines Werkzeugaufrufs: die MCP-Sitzung, ohne sie nur `mcp`. */
const connectionOf = (call: McpToolAsker): string => (call.client.session ? `mcp:${call.client.session}` : 'mcp')

/** Der Resolver für das Tor (`CallerOf`), aus den Tokens je Session und den Client-Tokens. */
export function createCallerOf(parts: CallerParts): CallerOf {
  return (call) =>
    callerOfTokens(parts, { agentToken: call.agentToken, clientToken: call.clientToken }, connectionOf(call))
}

/** Die Operationen, die ein eigener Lauf in dieser Umgebung jetzt hätte, gleich bei welchem Anbieter. */
export function operationsOfRun(gate: Pick<AgentApiGate, 'available'>, environment: AbsolutePath): readonly string[] {
  const run = { provider: 'claude', workdir: environment, runId: 'frage' } as const
  return gate.available({ ...minimapAgentCaller(SESSION_AGENT_ID, environment), run }).map(({ id }) => id)
}

/** Das Mini-Brain ruft das Tor ohne Session: ein `minimap-agent` mit Kennung, ohne `sessionId`. */
export function minimapAgentCaller(agentId: AgentId, environment: AbsolutePath, agentRevision?: string): MinimapAgent {
  return { kind: 'minimap-agent', agentId, environment, ...(agentRevision !== undefined && { agentRevision }) }
}
