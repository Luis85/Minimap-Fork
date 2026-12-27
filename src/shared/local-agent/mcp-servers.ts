/**
 * MCP-Server, die der Nutzer für die eigene Schleife von Ollama einträgt (ollama-integration/11, G12): nur aus
 * Minimaps Einstellungen, nie aus `.mcp.json` oder der Konfiguration von Claude. Je Server Name und Transport, stdio
 * (Befehl mit Argumenten, ohne Shell) oder HTTP (Streamable HTTP). Einstellungen `ollamaMcpServers` (alle Ordner) und
 * `ollamaFolderMcpServers` (je Ordner, G23); Schemas ohne `v.transform`, sie gehen ins Manifest des Vertrags.
 *
 * Der Wert einer Umgebungsvariable ist ein Geheimnis (app-rahmen/133, E134): In Einstellung, Antwort und Ereignis steht
 * nur sein Verweis (`StoredMcpServer`), das Fenster schickt einen neuen Wert (`McpServerInput`), und nur der Start eines
 * Servers bekommt ihn im Klartext (`McpServer`).
 */
import * as v from 'valibot'
import { secretRefSchema, type SecretRef } from '../setting-definitions/secret'

/** Längster Name eines Servers; mit dem Werkzeugnamen bleibt der Name für das Modell kurz. */
const MCP_SERVER_NAME_MAX = 32
/** So viele Server je Liste. */
export const MCP_SERVERS_MAX = 50

/**
 * Buchstaben und Ziffern, einzeln durch `-` oder `_` getrennt: kein `__` und kein `_` am Ende. So ist der Name vor
 * `__` im Werkzeugnamen eindeutig (`<server>__<werkzeug>`, `foreignToolName`).
 */
const mcpServerName = v.pipe(
  v.string(),
  v.maxLength(MCP_SERVER_NAME_MAX),
  v.regex(/^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/)
)

const text = (max: number) => v.pipe(v.string(), v.maxLength(max))

/** Die Verbindung über stdio, mit Variablen der Form `value`. */
const stdioWith = <S extends v.GenericSchema>(value: S) =>
  v.object({
    type: v.literal('stdio'),
    command: v.pipe(v.string(), v.minLength(1), v.maxLength(4096)),
    args: v.pipe(v.array(text(4096)), v.maxLength(100)),
    env: v.optional(v.pipe(v.record(v.pipe(v.string(), v.regex(/^[A-Za-z_][A-Za-z0-9_]*$/)), value), v.maxEntries(100)))
  })

const httpTransport = v.object({
  type: v.literal('http'),
  url: v.pipe(v.string(), v.maxLength(2048), v.url(), v.regex(/^[Hh][Tt][Tt][Pp][Ss]?:\/\//))
})

const serverWith = <S extends v.GenericSchema>(value: S) =>
  v.object({ name: mcpServerName, transport: v.variant('type', [stdioWith(value), httpTransport]) })

const plainValue = text(8192)

/** Ein Server, wie er startet: die Variablen im Klartext. So stand er bis app-rahmen/133 auch in `settings.json`. */
export const mcpServer = serverWith(plainValue)
export type McpServer = v.InferOutput<typeof mcpServer>

/** Ein Server, wie Einstellung und Fenster ihn kennen: je Variable der Verweis. */
export const storedMcpServer = serverWith(secretRefSchema)
export type StoredMcpServer = v.InferOutput<typeof storedMcpServer>

/** Ein Server aus dem Formular: je Variable ein neuer Wert oder der Verweis, der bleiben soll. */
export const mcpServerInput = serverWith(v.union([plainValue, secretRefSchema]))
export type McpServerInput = v.InferOutput<typeof mcpServerInput>

/**
 * Eine Änderung an der Liste eines Orts, nie die ganze Liste: Was das Fenster nicht zeigt oder was sich seither änderte,
 * bleibt so. `set` ersetzt den Server `replaces` an seiner Stelle und kommt sonst ans Ende.
 */
export const mcpServerChange = v.union([
  v.strictObject({ set: mcpServerInput, replaces: v.optional(mcpServerName) }),
  v.strictObject({ remove: mcpServerName })
])
export type McpServerChange = v.InferOutput<typeof mcpServerChange>

type EnvOf<T> = Record<string, T>
type WithEnv<T> = {
  name: string
  transport: { type: 'stdio'; command: string; args: string[]; env?: EnvOf<T> | undefined } | Extract<McpServer['transport'], { type: 'http' }> // prettier-ignore
}

/** Die Variablen eines Servers; über HTTP hat er keine. */
export const envOf = <T>({ transport }: WithEnv<T>): EnvOf<T> =>
  transport.type === 'stdio' ? (transport.env ?? {}) : {}

/** Derselbe Server mit jeder Variable, wie `change` sie macht. */
export function mapEnv<From, To>(server: WithEnv<From>, change: (value: From, name: string) => To): WithEnv<To> {
  const { name, transport } = server
  if (transport.type === 'http') return { name, transport }
  const { env, ...rest } = transport
  const next = env && Object.fromEntries(Object.entries(env).map(([key, value]) => [key, change(value, key)]))
  return { name, transport: { ...rest, ...(next && { env: next }) } }
}

export const isSecretRef = (value: string | SecretRef): value is SecretRef => typeof value !== 'string'

/**
 * Warum ein fremder MCP-Server nichts lieferte (ollama-integration/11), Teil von `ToolReason`:
 * - `server-unavailable`: Start oder Verbindung scheiterte, auch der Handschlag (`initialize`).
 * - `server-exited`: Der Prozess endete oder die Verbindung schloss, auch mitten im Aufruf.
 * - `aborted`: Der Aufruf wurde abgebrochen.
 * - `timeout`: keine Antwort in der Frist.
 * - `invalid-reply`: Die Antwort passt nicht zum Protokoll. Ein JSON-RPC-Fehler des Servers geht wie `isError` als
 *   gemeldeter Fehler ans Modell.
 */
export const MCP_REASONS = ['server-unavailable', 'server-exited', 'aborted', 'timeout', 'invalid-reply'] as const
export type McpReason = (typeof MCP_REASONS)[number]

const listOf = <S extends v.GenericSchema>(server: S) => v.pipe(v.array(server), v.maxLength(MCP_SERVERS_MAX))

export const mcpServerList = listOf(storedMcpServer)
/** Die Liste, wie sie bis app-rahmen/133 in `settings.json` stand. */
export const plainMcpServerList = listOf(mcpServer)

/** Die Server für einen Ordner (G23): seine eigenen vor denen für alle Ordner; ein Name gilt einmal, der erste zählt. */
export function mergedServers<S extends { readonly name: string }>(own: readonly S[], all: readonly S[]): S[] {
  const seen = new Set<string>()
  return [...own, ...all].filter((server) => !seen.has(server.name) && !!seen.add(server.name))
}
