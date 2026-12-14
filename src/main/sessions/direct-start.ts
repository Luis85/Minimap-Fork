import { sessionIdFrom, type AbsolutePath, type SessionId } from '../../shared/brands'
import type { Failure } from '../../shared/failure'
import { fillWorktreePlaceholders, type AgentWorktree } from '../../shared/git/worktree-agent'
import { messages } from '../../shared/i18n/current'
import type { StartPhase } from '../../shared/session-progress'
import type { DirectTerminalSessions } from '../ports/agent-provider'
import type { StartInput } from '../ports/claude-cli'
import type { DirectCommand } from '../terminal/direct-commands'

export type DirectStartOutcome =
  | { sessionId: SessionId; cwd: AbsolutePath; directCommand: DirectCommand }
  | { failure: Failure }

export function prepareStartInput(
  input: StartInput,
  worktree: AgentWorktree | undefined,
  literalPrompt: boolean | undefined
): StartInput {
  if (input.prompt === undefined || literalPrompt) return input
  return { ...input, prompt: fillWorktreePlaceholders(input.prompt, worktree) }
}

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
  const knownIds = direct.discoverStartedSession
    ? await (direct.snapshotKnownIds?.(cwd).catch(() => new Set<SessionId>()) ?? Promise.resolve(new Set<SessionId>()))
    : undefined
  const built = await direct.startCommand(filled, cwd, env)
  if (!built.ok) return { failure: built.failure }
  progress('discovering')
  const sessionId = dependencies.createSessionId?.() ?? sessionIdFrom(globalThis.crypto.randomUUID())!
  const discoverSessionId =
    direct.discoverStartedSession && knownIds ? () => direct.discoverStartedSession!(cwd, knownIds) : undefined
  return {
    sessionId,
    cwd,
    directCommand: { command: built.value, cwd, ...(discoverSessionId && { discoverSessionId }) }
  }
}
