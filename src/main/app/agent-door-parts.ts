/**
 * Die lokale Tür der Agenten-API im Zusammenbau (agenten-zugriff/16): solange die App läuft, lauscht sie unter einer
 * neuen Adresse je Start, unabhängig vom MCP-Endpunkt (ADR 0034). Hinter ihr liegt dasselbe Tor wie am Endpunkt
 * (`composeAgentApi`); den Aufrufer erkennt sie an denselben Tokens (Ticket 15), mit dem Weg `cli`.
 *
 * Scheitert das Öffnen, läuft die App weiter; die CLI antwortet dann `app-not-running`. `variables()` nennt die
 * Adresse für Sessions, die Minimap startet (`MINIMAP_AGENT_DOOR`), damit die CLI darin auch bei einem eigenen
 * Profil die Tür findet, und zwar ab dem Zusammenbau, nicht erst, wenn die Tür lauscht (P2-8).
 */
import { join } from 'node:path'
import { AGENT_DOOR_FILE, AGENT_DOOR_VARIABLE } from '../../shared/agent-api/door-frames'
import { agentDoorHost, agentDoorOptions } from '../adapters/agent-api-door/host'
import { callerOfTokens, createAgentDoor, type AgentApiGate, type ClientTokens, type SessionTokens } from '../agent-api'
import type { AgentDoorHost } from '../ports/agent-api-door'
import type { Disposable } from '../ports/disposable'
import type { PlatformId } from '../ports/host-platform'

interface AgentDoorWiring {
  gate: Pick<AgentApiGate, 'answer'>
  sessions: Pick<SessionTokens, 'recognize' | 'ended'>
  clients: Pick<ClientTokens, 'recognize'>
  /** Die Nutzerdaten der App; darin liegt die Datei der Tür (`agent-api/door.json`). */
  userData: string
  system: PlatformId
  /** Ohne: Pipe oder Socket (`agentDoorHost`); Tests geben den Ersatz. */
  host?: AgentDoorHost
  /** Das Öffnen scheiterte (für das Protokoll); ohne Grund im Text, nur dass es scheiterte. */
  onFailed?: () => void
}

interface AgentDoorParts extends Disposable {
  /** Die Adresse, sobald die Tür offen ist. */
  address(): string | undefined
  /** Die Variable für Sessions, die Minimap startet, ab dem Zusammenbau; leer nach einem Scheitern und dem Ende. */
  variables(): Record<string, string>
}

export function composeAgentDoor(parts: AgentDoorWiring): AgentDoorParts {
  const host = parts.host ?? agentDoorHost(agentDoorOptions(join(parts.userData, ...AGENT_DOOR_FILE), parts.system))
  const door = createAgentDoor({
    gate: parts.gate,
    callerOf: (tokens) => callerOfTokens(parts, tokens, 'cli')
  })
  // Die Adresse steht vor dem Lauschen fest (P2-8): Eine Session, die startet, während die Tür noch öffnet, bekommt
  // sie trotzdem; bis die Tür lauscht, antwortet die CLI dort `app-not-running`. Scheitert das Öffnen, fällt sie weg.
  let reserved: string | undefined = host.address
  let address: string | undefined
  let disposed = false
  let close = () => {}
  void host.open(door).then((listener) => {
    if ('reason' in listener) {
      reserved = undefined
      parts.onFailed?.()
      return
    }
    if (disposed) {
      listener.dispose()
      return
    }
    address = listener.address
    close = () => listener.dispose()
  })
  return {
    address: () => address,
    variables: (): Record<string, string> => (reserved === undefined ? {} : { [AGENT_DOOR_VARIABLE]: reserved }),
    dispose() {
      disposed = true
      reserved = undefined
      address = undefined
      close()
    }
  }
}
