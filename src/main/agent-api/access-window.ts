/**
 * Der Zugriff, wie ihn ein Fenster sieht und bedient (agenten-zugriff/17): Liste der erteilten Zugriffe und Anfragen seiner
 * Umgebung mit Namen, „Erteilen“ höchstens bis zur erbetenen Stufe, und die Zeilen „Vorab erteilt“ der
 * Einstellungen. Die Umgebung kommt immer vom Fenster, nie aus der Eingabe; entschieden wird im Register.
 */
import { covers, type AccessDuration, type AccessLevel, type GrantLevel } from '../../shared/agent-api/access'
import {
  durationFor,
  type GrantReason,
  type PreGrantRow,
  type WindowAccess
} from '../../shared/agent-api/access-overview'
import {
  holderFromKey,
  holderKey,
  sameHolder,
  type AccessHolder,
  type AgentId,
  type ClientId
} from '../../shared/agent-api/caller'
import { storedLevels, type PreGrantedAccess } from '../../shared/agent-api/stored-access'
import type { AbsolutePath } from '../../shared/brands'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import type { AccessRegister, GrantingRegister } from './access-register'

interface WindowAccessParts {
  register: Pick<AccessRegister, 'overview' | 'holdersIn'> & Pick<GrantingRegister, 'grant'>
  /** Der Name eines Halters für die Oberfläche: bis Ticket 15 die Kennung. */
  nameOf: (holder: AccessHolder) => string
  preGranted: () => PreGrantedAccess
  /** Die Minimap-Agenten der Umgebung (Agentenprofile unter `.minimap/agents/`). */
  agentsIn: (environment: AbsolutePath) => Promise<AgentId[]>
  /** Die Clients mit gültigem Client-Token für die Umgebung (agenten-zugriff/15): Nur sie stehen zur Wahl. */
  clientsIn?: ((environment: AbsolutePath) => readonly ClientId[]) | undefined
  platform: PathPlatform
}

type GrantResult = { ok: true } | { reason: GrantReason }

/** Die Kennung als Name, solange niemand einen Namen vergibt (Ticket 15 für Clients). */
export const holderId = (holder: AccessHolder): string => (holder.kind === 'agent' ? holder.agentId : holder.clientId)

/** Ohne Eintrag: eigene Agenten lesen die Ansicht (Q2), Clients haben nichts. */
const defaultLevel = (holder: AccessHolder): AccessLevel => (holder.kind === 'agent' ? 'view' : 'off')

export function createWindowAccess(parts: WindowAccessParts) {
  const { register, nameOf, platform } = parts

  function list(environment: AbsolutePath): WindowAccess {
    const { grants, requests } = register.overview(environment)
    return {
      grants: grants.map((grant) => ({ ...grant, name: nameOf(grant.holder) })),
      requests: requests.map((request) => ({ ...request, name: nameOf(request.holder) }))
    }
  }

  /** „Erteilen“ auf der Karte: nur auf eine offene Anfrage und höchstens die erbetene Stufe. */
  function grant(
    environment: AbsolutePath,
    input: { holder: AccessHolder; level: GrantLevel; duration: AccessDuration }
  ): GrantResult {
    const request = register.overview(environment).requests.find((one) => sameHolder(one.holder, input.holder))
    if (!request) return { reason: 'no-request' }
    if (!covers(request.level, input.level)) return { reason: 'above-request' }
    const duration = durationFor(input.level, input.duration)
    const granted = register.grant(input.holder, environment, input.level, duration, 'window-card')
    if (!('reason' in granted)) return granted
    // Ohne Client-Token gibt es auch die Anfrage nicht mehr.
    return { reason: granted.reason === 'unknown-client' ? 'no-request' : granted.reason }
  }

  /** Die gespeicherten Stufen der Umgebung je Halter; bei zwei Schreibweisen des Ordners die höhere, denn sie gilt. */
  function storedIn(environment: AbsolutePath): Map<string, AccessLevel> {
    const here = [...storedLevels(parts.preGranted(), platform).values()].filter((one) =>
      sameFolder(one.environment, environment, platform)
    )
    return new Map(here.map(({ holder, level }) => [holder, level]))
  }

  /**
   * Je Agent der Umgebung und je bekanntem Client eine Zeile; Agenten zuerst, dann nach Name. Ein Client ohne gültiges
   * Client-Token bekommt keine, auch wenn die Einstellung oder das Register ihn noch nennt (REL-148).
   */
  async function preGrants(environment: AbsolutePath): Promise<PreGrantRow[]> {
    const agents = await parts.agentsIn(environment)
    const stored = storedIn(environment)
    const clients = parts.clientsIn?.(environment)
    const { grants, requests } = register.overview(environment)
    const holders = [
      ...agents.map((agentId): AccessHolder => ({ kind: 'agent', agentId })),
      ...(clients ?? []).map((clientId): AccessHolder => ({ kind: 'client', clientId })),
      ...[...stored.keys()].flatMap((key) => holderFromKey(key) ?? []),
      ...[...grants, ...requests].map((one) => one.holder),
      ...register.holdersIn(environment)
    ]
    const offered = holders.filter((one) => one.kind === 'agent' || (clients?.includes(one.clientId) ?? true))
    const unique = offered.filter((one, index) => offered.findIndex((other) => sameHolder(one, other)) === index)
    return unique
      .map((holder) => ({ holder, name: nameOf(holder), level: stored.get(holderKey(holder)) ?? defaultLevel(holder) }))
      .sort((a, b) => a.holder.kind.localeCompare(b.holder.kind) || a.name.localeCompare(b.name))
  }

  return { list, grant, preGrants }
}

export type WindowAccessService = ReturnType<typeof createWindowAccess>
