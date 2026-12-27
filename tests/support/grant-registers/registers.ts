/**
 * Die Register von Erteilungen (E136, app-rahmen/143): Was hier steht, gibt jemandem ein Recht und ist keine Einstellung.
 * Für jedes gelten dieselben drei Regeln: nur im Profil, nur der Besitzer erteilt, unlesbar heißt nichts erteilt.
 * `grant-registers.test.ts` prüft sie je Zeile; ohne Prüfstand in `tests/unit/main/app/grant-registers/worlds.ts` oder Eintrag in `CHECKED_IN_EXTENSION`
 * übersetzt eine neue Zeile nicht.
 *
 * Der Gerätebestand von Remote Control gehört nicht hierher: Er wird ein Wert, der Rechte trägt (E149).
 */
import type { RequestEntry } from '@src/shared/contract/define'
import type { AgentOperation } from '@src/shared/agent-api/define-operation'
import { clientTokensCreate } from '@src/shared/agent-api/operations/decide-who-has-access'
import { workflowsActivate, workflowsGrant } from '@src/shared/agent-api/operations/decide-what-workflows-may-do'
import { inboxAccess } from '@src/shared/contract/inbox-access'
import { mcpEndpoint } from '@src/shared/contract/mcp-endpoint'
import { native } from '@src/shared/contract/native'
import { newSession } from '@src/shared/contract/new-session'
import type * as v from 'valibot'

/** Der Weg, der erteilt oder erweitert: eine Operation am Tor oder ein Eintrag des Fenstervertrags. */
type GrantingWay =
  | { readonly operation: AgentOperation }
  | { readonly entry: RequestEntry<v.GenericSchema, unknown, 'window'> }

interface GrantRegister {
  /** Relativ zum Ordner der Nutzerdaten. */
  readonly file: string
  /** Das Modul, das die Datei liest und schreibt. */
  readonly owner: string
  readonly granting: GrantingWay
}

/** Die Inbox, deren Zugriffe der Test erteilt. */
export const INBOX_ID = 'd6e0d0a6-c8ea-4bfd-a6f4-488471168ec9'

export const GRANT_REGISTERS = {
  'Freigaben der Workflows': {
    file: 'workflow-policy.json',
    owner: 'src/main/workflows/policy/ledger.ts',
    granting: { operation: workflowsGrant }
  },
  'Auslöser der Workflows': {
    file: 'workflow-triggers.json',
    owner: 'src/main/workflows/triggers/storage.ts',
    granting: { operation: workflowsActivate }
  },
  'Automationen nativer Sessions': {
    file: 'native-automations.json',
    owner: 'src/main/adapters/app-data/automation-store.ts',
    granting: { entry: native.automation }
  },
  'Werkzeuge der Erweiterungen': {
    file: 'extension-tools.json',
    owner: 'src/main/ipc/plugins/extension-development/tools-gateway.ts',
    granting: { entry: newSession.start }
  },
  'Zugriffe der Inbox': {
    file: `inbox-access-${INBOX_ID}.json`,
    owner: 'src/main/agent-inbox/access.ts',
    granting: { entry: inboxAccess.decide }
  },
  'Client-Tokens': {
    file: 'agent-api/clients.json',
    owner: 'src/main/agent-api/callers-client-tokens.ts',
    granting: { operation: clientTokensCreate }
  },
  'Token des MCP-Endpunkts': {
    file: 'mcp-endpoint/token',
    owner: 'src/main/mcp-endpoint/endpoint.ts',
    granting: { entry: mcpEndpoint.renewToken }
  }
} as const satisfies Record<string, GrantRegister>

export type GrantRegisterName = keyof typeof GRANT_REGISTERS

/** Gehört das Register einer Kern-Erweiterung, prüft sie es selbst: Sie kann fehlen, ohne dass hier etwas bricht. */
export const CHECKED_IN_EXTENSION = {
  'Werkzeuge der Erweiterungen': 'tests/unit/main/ipc/plugins/extension-development/grant-register.test.ts'
} as const satisfies Partial<Record<GrantRegisterName, string>>

export type CoreRegisterName = Exclude<GrantRegisterName, keyof typeof CHECKED_IN_EXTENSION>

/** Woran man ein Register in einer Liste von Schlüsseln erkennt: sein Dateiname ohne Endung, in jeder Schreibweise. */
const MARKS: Readonly<Record<GrantRegisterName, readonly string[]>> = {
  'Freigaben der Workflows': ['workflowpolicy'],
  'Auslöser der Workflows': ['workflowtriggers'],
  'Automationen nativer Sessions': ['nativeautomations'],
  'Werkzeuge der Erweiterungen': ['extensiontools'],
  'Zugriffe der Inbox': ['inboxaccess'],
  'Client-Tokens': ['agentapiclients', 'clienttokens'],
  'Token des MCP-Endpunkts': ['mcpendpointtoken']
}

/** Die Register, die eine Liste von Schlüsseln nennt. `settings.list` (app-rahmen/122) darf keines nennen. */
export function registersNamedIn(keys: readonly string[]): GrantRegisterName[] {
  const plain = keys.map((key) => key.toLowerCase().replace(/[^a-z0-9]/g, ''))
  const names = Object.keys(MARKS) as GrantRegisterName[]
  return names.filter((name) => MARKS[name].some((mark) => plain.some((key) => key.includes(mark))))
}
