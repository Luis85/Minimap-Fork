/**
 * Der MCP-Server `minimap-interactions` für Sessions, die `claude --bg` startet (Q96, wie das Studio-Werkzeug in
 * `../studio/tool.ts`): Terminal-Starts aus dem Dialog und Ticketläufe des Autopiloten. Nur wenn die Interaktionen für
 * die Umgebung des Arbeitsordners an sind (Ticket 10). Der erste Start bekommt eine Datei für `--mcp-config` unter
 * einem festen Pfad je Session in den App-Daten, mit einem Token für diesen Prozess; die Session nennt `bind` nach.
 * Eine `--bg`-Session behält ihre Start-Optionen (Spike design-studio/06): Vor jedem Wecken (`--bg --resume`,
 * `claude attach`) schreibt die App darum nur den Inhalt dieser Datei neu, mit neuem Token, und widerruft den alten
 * Grant. Ist die Umgebung inzwischen aus oder fehlt die Pipe, steht in der Datei kein Server: Die Session läuft ohne
 * Werkzeug weiter. Die Datei einer gebundenen Session wird nie gelöscht, denn ohne sie endet die Session beim Wecken.
 * Welche Session welche Datei hat, steht in `interaction-sessions.json` (übersteht einen Neustart der App).
 *
 * Keine Konfiguration von Claude Code ändert sich (ADR 0028): nur eigene Dateien in den App-Daten. Terminal-Sessions
 * bleiben ohne Einschränkungen; der Server kommt nur hinzu: kein `--strict-mcp-config`, keine Werkzeugliste, kein
 * Modus, kein Skill, die Isolation des nativen Wegs gilt hier nicht.
 */
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import { sessionIdSchema, type AbsolutePath, type SessionId } from '../../shared/brands'
import { interactionsMcpConfig, interactionsMcpServers } from '../../shared/interactions/mcp'
import { isRecord } from '../../shared/util/as-object'
import { APP_FILES, type AppData } from '../ports/app-data'
import type { InteractionSessions, InteractionSessionStart } from '../ports/interaction-launch'
import type { Logger } from '../ports/logger'
import type { LocalToolHost, StudioPipeListener } from '../ports/studio-tool'
import type { InteractionGateway } from './gateway'

/** So viele Sessions mit Datei merkt sich die App höchstens. */
const MAX_SESSIONS = 500
/** Der Anfang jedes Schlüssels: Das Aufräumen beim Start lässt diese Dateien stehen. */
export const SESSION_KEY_PREFIX = 'session-'

const entrySchema = v.object({
  key: v.pipe(v.string(), v.regex(/^session-[a-z0-9-]{1,56}$/)),
  cwd: v.pipe(v.string(), v.nonEmpty(), v.brand('AbsolutePath'))
})
type Entry = v.InferOutput<typeof entrySchema>

interface SessionToolParts {
  environmentOf(cwd: AbsolutePath): AbsolutePath | undefined
  enabled(environmentPath: AbsolutePath): boolean
  host: LocalToolHost
  gateway: InteractionGateway
  appData: AppData
  /** Die Pipe des Servers, geteilt mit den nativen Läufen (`launch.ts`). */
  listen(): Promise<StudioPipeListener | undefined>
  /** Das Aufräumen beim Start; erst danach entsteht eine Datei. */
  swept: Promise<void>
  log: Pick<Logger, 'error'>
}

/** Kein Server: So startet eine Session ohne Werkzeug, statt an einer fehlenden Datei zu enden. */
const NO_SERVER = `${JSON.stringify({ mcpServers: {} }, null, 2)}\n`

export function createInteractionSessionTool(parts: SessionToolParts): InteractionSessions {
  const { host, gateway, appData, log } = parts
  /** Der jüngste Grant je Datei; ein neuer ersetzt ihn. */
  const current = new Map<string, string>()

  function sessions(): Record<string, Entry> {
    try {
      const all = appData.read(APP_FILES.interactionSessions)
      if (!isRecord(all)) return {}
      const out: Record<string, Entry> = {}
      for (const [id, entry] of Object.entries(all).slice(-MAX_SESSIONS)) {
        const parsed = v.safeParse(entrySchema, entry)
        if (v.is(sessionIdSchema, id) && parsed.success) out[id] = parsed.output
      }
      return out
    } catch {
      return {}
    }
  }

  function remember(session: SessionId, entry: Entry): void {
    try {
      appData.update(APP_FILES.interactionSessions, (now) => {
        const kept = Object.entries(isRecord(now) ? now : {}).filter(([id]) => id !== session)
        return Object.fromEntries([...kept.slice(-(MAX_SESSIONS - 1)), [session, entry]])
      })
    } catch (error) {
      log.error('Session mit Server minimap-interactions merken', error)
    }
  }

  /** Ein neues Token für die Datei `entry.key`; ohne Umgebung, Freigabe oder Pipe die Datei ohne Server. */
  async function write(entry: Entry, session?: SessionId): Promise<AbsolutePath | undefined> {
    const previous = current.get(entry.key)
    if (previous) gateway.revoke(previous)
    current.delete(entry.key)
    await parts.swept
    const server = host.server
    const environmentId = server && parts.environmentOf(entry.cwd)
    const listener = environmentId && parts.enabled(environmentId) ? await parts.listen() : undefined
    if (!server || !environmentId || !listener) return written(entry.key, NO_SERVER)
    const { token, grant } = gateway.issue({
      environmentId,
      root: entry.cwd,
      principal: 'claude',
      sessionId: session,
      runId: randomUUID(),
      lasting: true
    })
    current.set(entry.key, grant.id)
    // Ohne Skill: Terminal-Sessions bekommen nur die Werkzeuge, keine Texte dazu (Q96).
    const servers = interactionsMcpServers(server, listener.address, token)
    const path = await written(entry.key, interactionsMcpConfig(servers))
    if (!path) {
      gateway.revoke(grant.id)
      current.delete(entry.key)
    }
    return path
  }

  async function written(key: string, text: string): Promise<AbsolutePath | undefined> {
    const path = await host.writeConfig(key, text)
    if (typeof path === 'string') return path
    log.error('Konfiguration des Servers minimap-interactions schreiben', path.reason)
    return undefined
  }

  return {
    /**
     * Ein erster Start im Arbeitsordner `cwd`: die Datei für `--mcp-config`; `undefined`, wenn die Umgebung aus ist
     * oder dieser Build den Server nicht starten kann. Wirft nie.
     */
    async start(cwd: AbsolutePath): Promise<InteractionSessionStart | undefined> {
      const environmentId = host.server && parts.environmentOf(cwd)
      if (!environmentId || !parts.enabled(environmentId)) return undefined
      const entry: Entry = { key: `${SESSION_KEY_PREFIX}${randomUUID()}`, cwd }
      const config = await write(entry).catch((error: unknown) => {
        log.error('Start mit Server minimap-interactions vorbereiten', error)
        return undefined
      })
      // Ohne Grant (keine Pipe) lohnt die Datei nicht: Der Start geht ohne Server.
      const grantId = current.get(entry.key)
      if (!config || !grantId) {
        if (config) void host.removeConfig(entry.key)
        return undefined
      }
      return {
        config,
        bind(session) {
          gateway.bind(grantId, session)
          remember(session, entry)
        },
        cancel() {
          gateway.revoke(grantId)
          current.delete(entry.key)
          void host.removeConfig(entry.key)
        }
      }
    },
    /** Vor dem Wecken einer Session mit Datei: nur deren Inhalt, mit neuem Token oder ohne Server. Wirft nie. */
    async wake(session: SessionId): Promise<void> {
      const entry = sessions()[session]
      if (!entry) return
      await write(entry, session).catch((error: unknown) => log.error('Session mit minimap-interactions wecken', error))
    }
  }
}
