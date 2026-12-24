/**
 * Der Server `minimap` für Sessions aus `claude --bg` (agenten-zugriff/27, ADR 0047 Nachtrag 9): Starts aus dem Dialog
 * und Ticketläufe des Autopiloten. Eine solche Session behält ihre Startoptionen, und die Umgebung des Starts erreicht
 * sie nicht (der Hintergrunddienst startet sie). Darum bekommt sie eine Datei für `--mcp-config` unter einem festen
 * Pfad in den App-Daten, mit Token und Tür als Klartext, nur für diese Session gültig. Vor jedem Wecken schreibt die App
 * denselben Pfad mit neuem Token; das alte endet damit.
 *
 * Bekommt der Ordner die Agenten-API nicht (Schalter aus, keine Umgebung, keine Tür), steht in der Datei kein Server.
 * Die Datei einer Session wird nie gelöscht, auch nicht nach einem abgebrochenen Start: Ohne sie endet die Session beim
 * Wecken. Ordner und Anfang `session-` sind die der früheren Dateien von `minimap-interactions`, damit deren Sessions
 * beim nächsten Wecken `minimap` bekommen (agenten-zugriff/28).
 *
 * Keine Konfiguration von Claude Code ändert sich (ADR 0028), und Terminal-Sessions bleiben ohne Einschränkungen.
 */
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import { AGENT_DOOR_VARIABLE } from '../../shared/agent-api/server-identity'
import type { RunProvider } from '../../shared/agent-api/caller'
import { claudeSessionServerFile, type SessionServerCommand } from '../../shared/agent-api/session-server'
import { absolutePathSchema, type AbsolutePath, type SessionId } from '../../shared/brands'
import { NO_MCP_SERVERS } from '../../shared/mcp/server-switch'
import { readSessionConfigs, withSessionConfig } from '../../shared/sessions/session-configs'
import type { Logger } from '../ports/logger'
import type { ProfileDocument } from '../ports/profile-document'
import { contentOf, writeFailure } from '../ports/stored-content'
import type { SessionServerFiles } from '../ports/session-server-files'
import type { ToolConfigFiles } from '../ports/studio-tool'

/** So viele Sessions mit Datei merkt sich die App höchstens. */
const MAX_SESSIONS = 500
/** Dateien je Lauf, die frühere Fassungen von `minimap-interactions` hinterließen. */
const OLD_RUN_PREFIX = 'interactions-'

const entrySchema = v.object({
  key: v.pipe(v.string(), v.regex(/^session-[a-z0-9-]{1,56}$/)),
  cwd: absolutePathSchema
})
type Entry = v.InferOutput<typeof entrySchema>

/** Ein dauerhaftes Token mit seinen Variablen (`sessionVariables`). */
interface FileToken {
  readonly variables: Readonly<Record<string, string>>
  bind(session: SessionId): void
  end(): void
}

interface SessionServerFilesParts {
  /** Wie der Server startet. */
  server: SessionServerCommand
  /** Der Schalter `mcpServerMinimap`. */
  on(): boolean
  /** Ein Token für die Datei `file`, ohne Umgebung keins; ein neues beendet das vorige derselben Datei. */
  tokenOf(session: { cwd: string; provider: RunProvider; file: string; sessionId?: SessionId }): FileToken | undefined
  files: ToolConfigFiles
  /** Welche Session welche Datei hat; übersteht einen Neustart der App. */
  stored: ProfileDocument
  log: Pick<Logger, 'error'>
}

export function createSessionServerFiles(parts: SessionServerFilesParts): SessionServerFiles {
  const { files, stored, log } = parts
  /** Das jüngste Token je Datei. */
  const current = new Map<string, FileToken>()
  const swept = files.clearConfigs(OLD_RUN_PREFIX)

  const entryOf = (session: SessionId): Entry | undefined => {
    const read = stored.read()
    if (!read.ok) log.error('Datei des Servers minimap einer Session lesen', read.reason)
    return readSessionConfigs(contentOf(read), entrySchema, MAX_SESSIONS)[session]
  }

  function remember(session: SessionId, entry: Entry): void {
    const failure = writeFailure(stored.update((now) => withSessionConfig(now, session, entry, MAX_SESSIONS)))
    if (failure) log.error('Session mit Server minimap merken', failure)
  }

  function release(key: string): void {
    current.get(key)?.end()
    current.delete(key)
  }

  async function written(key: string, text: string): Promise<AbsolutePath | undefined> {
    const path = await files.writeConfig(key, text)
    if (typeof path === 'string') return path
    log.error('Datei des Servers minimap schreiben', path.reason)
    return undefined
  }

  /** Ein neues Token für die Datei; ohne Schalter, Umgebung oder Tür keins. */
  function issue({ key, cwd }: Entry, sessionId?: SessionId): FileToken | undefined {
    release(key)
    if (!parts.on()) return undefined
    const issued = parts.tokenOf({ cwd, provider: 'claude', file: key, ...(sessionId && { sessionId }) })
    if (!issued) return undefined
    // Ohne Tür erreicht der Server die App nicht (`minimap autopilot` ohne Fenster).
    if (!issued.variables[AGENT_DOOR_VARIABLE]) {
      issued.end()
      return undefined
    }
    current.set(key, issued)
    return issued
  }

  async function write(entry: Entry, token: FileToken | undefined): Promise<AbsolutePath | undefined> {
    await swept
    const text = token ? claudeSessionServerFile(parts.server, token.variables) : NO_MCP_SERVERS
    const path = await written(entry.key, text)
    if (!path) release(entry.key)
    return path
  }

  return {
    async start(cwd) {
      const entry: Entry = { key: `session-${randomUUID()}`, cwd }
      const token = issue(entry)
      if (!token) return undefined
      const config = await write(entry, token)
      if (!config) return undefined
      return {
        config,
        bind(session) {
          token.bind(session)
          remember(session, entry)
        },
        // Ein Start, der als gescheitert gilt, kann trotzdem laufen (unklarer Start): Die Datei bleibt, ohne Server.
        cancel() {
          release(entry.key)
          void written(entry.key, NO_MCP_SERVERS)
        }
      }
    },
    async wake(session) {
      const entry = entryOf(session)
      if (entry) await write(entry, issue(entry, session))
    }
  }
}
