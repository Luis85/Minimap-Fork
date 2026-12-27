/**
 * Woran das Tor der Agenten-API einen Aufrufer erkennt (agenten-zugriff/15, Q3, Spec „Aufrufer“): Namen der
 * Variablen und Kopfzeilen, die Formen der beiden Tokens und ihre gekürzte Anzeige. Rein, ohne Node.
 *
 * - **Token je Session** (`MINIMAP_AGENT_TOKEN`): Minimap setzt es in jede Session, die es startet. Es gilt, solange
 *   die Session läuft, und nur im Speicher des Hauptprozesses. CLI und stdio-MCP lesen es aus der Umgebung, HTTP-MCP
 *   bekommt es als Kopfzeile `X-Minimap-Agent`.
 * - **Client-Token** (`MINIMAP_CLIENT_TOKEN`): der Nutzer erteilt es einem fremden Client in der Oberfläche; Minimap
 *   speichert nur den Hash. Der Client schickt es als Kopfzeile `X-Minimap-Client` neben dem Token des Rechners, die
 *   CLI liest es aus der Umgebung (Ticket 16).
 *
 * Das Token des Rechners (`MINIMAP_MCP_TOKEN`) allein ergibt nie einen Aufrufer. Die Vorsilben unterscheiden die drei
 * Tokens; keines passt auf das Muster eines anderen.
 */
import * as v from 'valibot'
import { agentIdSchema } from './caller'

/** Die Variable mit dem Token je Session. */
export const AGENT_TOKEN_VARIABLE = 'MINIMAP_AGENT_TOKEN'
/** Die Variable, aus der ein fremder Client (und die CLI) sein Client-Token liest. */
export const CLIENT_TOKEN_VARIABLE = 'MINIMAP_CLIENT_TOKEN'
/** Die Kopfzeile mit dem Token je Session über HTTP-MCP. */
export const AGENT_TOKEN_HEADER = 'X-Minimap-Agent'
/** Die Kopfzeile mit dem Client-Token über HTTP-MCP. */
export const CLIENT_TOKEN_HEADER = 'X-Minimap-Client'

const SESSION_PREFIX = 'mma_'
const CLIENT_PREFIX = 'mmc_'
/** 32 Zufallsbytes in base64url sind 43 Zeichen. */
const BODY = '[A-Za-z0-9_-]{43}'
export const SESSION_TOKEN_PATTERN = new RegExp(`^${SESSION_PREFIX}${BODY}$`)
export const CLIENT_TOKEN_PATTERN = new RegExp(`^${CLIENT_PREFIX}${BODY}$`)

/** Ein Token je Session aus 32 Zufallsbytes (base64url). */
export function sessionTokenOf(random: string): string {
  return SESSION_PREFIX + random
}

/** Ein Client-Token aus 32 Zufallsbytes (base64url). */
export function clientTokenOf(random: string): string {
  return CLIENT_PREFIX + random
}

/** Nur Sessions ohne Agent teilen diese Kennung (E89). */
export const SESSION_AGENT_ID = v.parse(agentIdSchema, 'minimap')

/** Ein Profil aus dem Projekt darf niemals die Erteilungen gewöhnlicher Sessions übernehmen. */
export const profileAgentId = v.pipe(
  agentIdSchema,
  v.check((id) => id !== SESSION_AGENT_ID)
)

/** Wie ein Token auf dem Bildschirm steht: Vorsilbe und vier Zeichen, nie mehr. */
export function shortToken(token: string): string {
  return `${token.slice(0, SESSION_PREFIX.length + 4)}…`
}

/** Der Name eines Client-Tokens, den der Nutzer vergibt; nur die Oberfläche zeigt ihn. */
export const clientTokenNameSchema = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(80))

/**
 * Die Kopfzeilen eines Eintrags für einen fremden Client (etwa `.mcp.json`): nur Variablen, nie ein Geheimnis
 * (ADR 0028). Der Client erweitert sie beim Start aus seiner Umgebung.
 */
export const CLIENT_ENTRY_HEADERS = {
  Authorization: 'Bearer ${MINIMAP_MCP_TOKEN}',
  [CLIENT_TOKEN_HEADER]: `\${${CLIENT_TOKEN_VARIABLE}}`
} as const

/** Ein Wert, den der Client nicht erweitert hat (`${NAME}` wörtlich, auch mit Vorgabe). */
const UNEXPANDED = /^\$\{[A-Z_][A-Z0-9_]*(:-[^}]*)?\}$/

/** Der vorgelegte Token, oder `undefined`, wenn keiner da ist: leer und unerweitert zählen wie keiner. */
export function presentedToken(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed === undefined || trimmed === '' || UNEXPANDED.test(trimmed) ? undefined : trimmed
}

/** Was ein Aufruf vorlegt, roh aus Kopfzeile oder Umgebung. */
export interface PresentedTokens {
  readonly agentToken?: string | undefined
  readonly clientToken?: string | undefined
}

/**
 * Die Tokens aus der Umgebung eines Prozesses: so legen CLI (Ticket 16) und stdio-MCP sie vor, dieselben wie über die
 * Kopfzeilen von HTTP-MCP.
 */
export function tokensFromEnvironment(env: Readonly<Record<string, string | undefined>>): PresentedTokens {
  return { agentToken: env[AGENT_TOKEN_VARIABLE], clientToken: env[CLIENT_TOKEN_VARIABLE] }
}
