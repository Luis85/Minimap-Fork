/**
 * Bereitet einen Lauf für den MCP-Server `minimap-interactions` vor
 * (agent-driven-interactions/02, Q75): nur für eine ausdrücklich aktivierte
 * Umgebung und nur, wenn dieser Build den MCP-Prozess starten kann. Dann ein
 * Token je Lauf, die Datei für `--mcp-config` (0600) und beim Ende des Laufs
 * Widerruf und Löschen. Die Pipe geht beim ersten Lauf auf und bleibt offen.
 */
import { interactionsMcpConfig } from '../../shared/interactions/mcp'
import type { InteractionLaunch, InteractionRun } from '../ports/interaction-launch'
import type { StudioPipeListener, StudioToolHost } from '../ports/studio-tool'
import type { InteractionGateway } from './gateway'

interface InteractionLaunchParts {
  /** Ist die Umgebung dieses Ordners aktiviert? */
  enabled(cwd: string): boolean
  host: StudioToolHost
  gateway: InteractionGateway
  /** Wer aufruft; für native Claude-Läufe `claude`. */
  principal: string
}

/** Fester, unverwechselbarer Schlüssel der Datei je Lauf. */
const keyOf = (runId: string): string => `run-${runId.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`.slice(0, 64)

export function createInteractionLaunch(parts: InteractionLaunchParts): InteractionLaunch & { dispose(): void } {
  let listening: Promise<StudioPipeListener | undefined> | undefined

  function listen(): Promise<StudioPipeListener | undefined> {
    listening ??= parts.host
      .listen(() => parts.gateway.connect())
      .then((listener) => ('reason' in listener ? undefined : listener))
    return listening
  }

  async function prepare({ cwd, sessionId, runId }: InteractionRun) {
    const server = parts.host.server
    if (!server || !parts.enabled(cwd)) return undefined
    const listener = await listen()
    if (!listener) return undefined
    const { token, grant } = parts.gateway.issue({
      environmentId: cwd,
      root: cwd,
      principal: parts.principal,
      sessionId,
      runId
    })
    const key = keyOf(runId)
    const configPath = await parts.host.writeConfig(key, interactionsMcpConfig(server, listener.address, token))
    if (typeof configPath !== 'string') {
      parts.gateway.revoke(grant.id)
      return undefined
    }
    return {
      configPath,
      async release() {
        parts.gateway.revoke(grant.id)
        await parts.host.removeConfig(key)
      }
    }
  }

  return {
    prepare,
    dispose() {
      void listening?.then((listener) => listener?.dispose())
    }
  }
}
