/**
 * Die Verwaltung der Client-Tokens für `minimap token` (agenten-zugriff/35, ADR 0059): beantwortet den Rahmen `token` der
 * lokalen Tür, auf demselben Bestand und demselben Register wie das Fenster. Sie ist keine Operation: Nur die Tür bekommt
 * sie, nie das Tor oder ein MCP-Server.
 *
 * Eine Stufe erteilt sie nur als `see` (E13, E85) und immer bis zum Ende des Kerns, nie in `agentApiAccess`. Ein Widerruf
 * nimmt dort die Einträge des Clients heraus, wie im Fenster.
 * Ob ein Mensch am Terminal sitzt, prüft allein das Programm der CLI (`own-command.ts`); hier lässt es sich nicht
 * nachprüfen.
 */
import { isAbsolute } from 'node:path'
import { sameHolder, type AccessHolder, type ClientId } from '../../shared/agent-api/caller'
import type { TokenCommand, TokenLevel, TokenReply, TokenRow } from '../../shared/agent-api/client-token-frames'
import type { TokenRefusal } from '../../shared/agent-api/own-commands'
import type { AbsolutePath } from '../../shared/brands'
import type { GrantWay } from '../../shared/agent-api/grant-journal'
import type { AccessRegister, GrantingRegister } from './access-register'
import type { ClientTokenEntry, ManagedClientTokens } from './callers-client-tokens'

interface TokenDeskParts {
  /** Die Client-Tokens, wie das Fenster sie bedient: Jede Änderung erreicht die Fenster. */
  clients: ManagedClientTokens
  /** Sind die gespeicherten Tokens gelesen? `false`: Die Datei ist nicht lesbar. */
  loaded: Promise<boolean>
  register: Pick<AccessRegister, 'grantBlockedBy' | 'overview'> & Pick<GrantingRegister, 'grant'>
  /** Der Ordner in kanonischer Form, wie das Fenster ihn beim Öffnen speichert; `undefined`, wenn dort keiner ist. */
  folderOf: (path: string) => Promise<AbsolutePath | undefined>
  /** Ist der Server `minimap` an (`mcpServerMinimap`)? */
  serverOn: () => boolean
}

type CreateRefusal = Extract<Awaited<ReturnType<ManagedClientTokens['create']>>, { reason: unknown }>['reason']
type Answer = { ok: true; value: TokenReply } | { reason: TokenRefusal }

/** `signal`: Der Fragende ist fort. */
export type TokenDesk = (command: TokenCommand, signal?: AbortSignal) => Promise<Answer>

const holderOfClient = (clientId: ClientId): AccessHolder => ({ kind: 'client', clientId })

/** Der Grund für die CLI. Der Rahmen prüft den Namen schon, und eine unbekannte Kennung gibt es beim Anlegen nicht. */
const refusalOf = (reason: CreateRefusal): TokenRefusal =>
  reason === 'not-loaded' || reason === 'not-recorded' ? reason : 'write-failed'

export function createTokenDesk(parts: TokenDeskParts): TokenDesk {
  const { clients, register } = parts
  const server = () => (parts.serverOn() ? ('on' as const) : ('off' as const))

  function rowOf({ clientId, name, environment, hint }: ClientTokenEntry): TokenRow {
    const { grants } = register.overview(environment)
    const level = grants.find(({ holder }) => sameHolder(holder, holderOfClient(clientId)))?.level ?? 'off'
    return { client: clientId, name, folder: environment, hint, level }
  }

  /** Erteilt die Stufe, oder nennt, was dagegen spricht; dann ist nichts geändert (E262, E270). */
  function grant(
    { clientId, environment }: ClientTokenEntry,
    level: TokenLevel,
    way: GrantWay
  ): TokenRefusal | undefined {
    if (level === 'control') return 'level-too-high'
    const blocked = register.grantBlockedBy(holderOfClient(clientId), environment, level)
    if (blocked) return blocked
    // Ohne Zeile im Journal der Erteilungen gilt keine Stufe (E84).
    const granted = register.grant(holderOfClient(clientId), environment, level, 'app', way)
    return 'reason' in granted ? granted.reason : undefined
  }

  async function create(
    { name, folder, level = 'see' }: Extract<TokenCommand, { create: unknown }>['create'],
    signal?: AbortSignal
  ): Promise<Answer> {
    if (level === 'control') return { reason: 'level-too-high' }
    // Ein relativer Ordner gälte dem Arbeitsordner des Kerns, nicht dem des Fragenden.
    const environment = isAbsolute(folder) ? await parts.folderOf(folder) : undefined
    if (!environment) return { reason: 'folder-not-found' }
    const created = await clients.create(name, environment, 'cli-create')
    if ('reason' in created) return { reason: refusalOf(created.reason) }
    // Ist der Fragende fort, sah das Token niemand: Es soll nicht liegen bleiben.
    const refused = signal?.aborted ? 'write-failed' : grant(created.entry, level, 'cli-create')
    if (refused) {
      await clients.revoke(created.entry.clientId, 'cli-create')
      return { reason: refused }
    }
    return { ok: true, value: { ...rowOf(created.entry), server: server(), token: created.token } }
  }

  async function revoke(entry: ClientTokenEntry): Promise<Answer> {
    const row = { ...rowOf(entry), level: 'off' as const }
    const revoked = await clients.revoke(entry.clientId, 'cli-revoke')
    if (!('reason' in revoked)) return { ok: true, value: { ...row, server: server() } }
    // Im Speicher ist es schon weg; in der Datei steht es noch und gälte nach einem Neustart wieder.
    return { reason: revoked.reason === 'unknown-client' ? 'not-found' : 'revoke-not-saved' }
  }

  return async (command, signal) => {
    // Eine unlesbare Datei ist nicht leer: Sonst hielte jemand ein Token für widerrufen, das wieder gelten kann (M2-10).
    if (!(await parts.loaded)) return { reason: 'not-loaded' }
    if ('create' in command) return create(command.create, signal)
    if ('list' in command) return { ok: true, value: { tokens: clients.list().map(rowOf), server: server() } }
    const { client } = 'revoke' in command ? command.revoke : command.grant
    const entry = clients.list().find(({ clientId }) => clientId === client)
    if ('revoke' in command) {
      const revoked = entry ?? clients.unsavedRevocation(client)
      return revoked ? revoke(revoked) : { reason: 'not-found' }
    }
    if (!entry) return { reason: 'not-found' }
    const refused = grant(entry, command.grant.level ?? 'see', 'cli-grant')
    return refused ? { reason: refused } : { ok: true, value: { ...rowOf(entry), server: server() } }
  }
}
