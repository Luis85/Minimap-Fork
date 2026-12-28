import { sessionIdFrom, type AbsolutePath, type SessionId } from '../../shared/brands'
import type { Failure } from '../../shared/failure'
import { messages } from '../../shared/i18n/current'
import type { StartPhase } from '../../shared/session-progress'
import type { DirectTerminalSessions } from '../ports/agent-provider'
import type { StartInput } from '../ports/claude-cli'
import type { DirectCommand } from '../terminal'

export type DirectStartOutcome =
  | { sessionId: SessionId; cwd: AbsolutePath; directCommand: DirectCommand }
  | { failure: Failure; reason?: 'permission-required' | 'no-folder' }

export async function launchDirect(
  dependencies: { canLaunch?: (() => Promise<boolean>) | undefined; createSessionId?: (() => SessionId) | undefined },
  direct: DirectTerminalSessions,
  filled: StartInput,
  cwd: AbsolutePath,
  env: Readonly<Record<string, string>> | undefined,
  progress: (phase: StartPhase) => void
): Promise<DirectStartOutcome> {
  if (dependencies.canLaunch && !(await dependencies.canLaunch()))
    return { failure: { kind: 'gone', message: messages().failures.common.launchDenied } }
  progress('launching')
  const sessionId = dependencies.createSessionId?.() ?? sessionIdFrom(globalThis.crypto.randomUUID())!
  const discoverSessionId = await prepareDirectDiscovery(direct, cwd, sessionId, filled.prompt)
  const built = await direct.startCommand(filled, cwd, env)
  if (!built.ok) return { failure: built.failure }
  progress('discovering')
  return {
    sessionId,
    cwd,
    directCommand: {
      command: built.value,
      cwd,
      instanceId: filled.providerId,
      ...(discoverSessionId && { discoverSessionId })
    }
  }
}

/** Auch ein Start ohne Fenster muss die lokale Kennung an das richtige Transkript binden. */
export async function prepareDirectDiscovery(
  direct: Omit<DirectTerminalSessions, 'startCommand'>,
  cwd: AbsolutePath,
  sessionId: SessionId,
  prompt?: string
) {
  if (!direct.discoverStartedSession) return
  const known = await direct.snapshotKnownIds?.(cwd).catch(() => undefined)
  if (!known) return
  return async (output?: string) => {
    const found = await direct.discoverStartedSession!(cwd, known, prompt, output)
    if (!found || (direct.bind && !direct.bind(sessionId, found))) return undefined
    return found
  }
}
