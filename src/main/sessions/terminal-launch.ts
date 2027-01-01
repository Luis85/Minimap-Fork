import type { Failure } from '../../shared/failure'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import { messages } from '../../shared/i18n/current'
import type { StartPhase } from '../../shared/session-progress'
import type { AttachId, StartInput } from '../ports/claude-cli'
import type { RunInTerminal, NewSessionDependencies } from './new-session'
import type { StartTools } from './start-tools'
import type { backgroundWriter } from './background-writer'
import { launchDirect, type DirectStartOutcome } from './direct-start'
import { launch } from './launch-background'
export type StartedOutcome = { sessionId: SessionId; attachId: AttachId; cwd: AbsolutePath } | DirectStartOutcome

/** Reserviert den Eintrag vor dem Start und bindet eine direkte PTY an genau diese Kennung. */
export function prepareTerminal(
  dependencies: NewSessionDependencies,
  input: StartInput,
  direct: boolean,
  place: Parameters<NewSessionDependencies['terminals']['prepareSession']>[0]['place']
) {
  const handle = direct ? dependencies.createSessionId?.() : undefined
  const ticket = dependencies.terminals.prepareSession({
    direct,
    place,
    provider: input.providerId ?? DEFAULT_PROVIDER_ID,
    account: input.account,
    request: dependencies.request,
    ...(handle && { handle })
  })
  if ('reason' in ticket) {
    const failure: Failure =
      ticket.reason === 'busy'
        ? { kind: 'busy', message: messages().nativeChat.writer.busy }
        : { kind: 'not-started', message: messages().failures.newSession.storage }
    return { failure }
  }
  const prepared = direct ? { ...dependencies, createSessionId: () => ticket.id } : dependencies
  return { ticket, prepared }
}

export async function launchPrepared(
  dependencies: NewSessionDependencies,
  filled: StartInput,
  cwd: AbsolutePath,
  env: Readonly<Record<string, string>> | undefined,
  options: {
    configs: StartTools['configs']
    progress: (phase: StartPhase) => void
    viaTerminal: RunInTerminal | undefined
    accepted?: ReturnType<typeof backgroundWriter>['accepted'] | undefined
  }
): Promise<StartedOutcome> {
  const direct = dependencies.directTerminalFor?.(filled.providerId)
  if (direct) return launchDirect(dependencies, direct, filled, cwd, env, options.progress)
  if (filled.providerId && filled.providerId !== DEFAULT_PROVIDER_ID)
    return { failure: { kind: 'invalid-input', message: messages().failures.common.executionDenied } }
  return launch(dependencies, { ...filled, ...options.configs }, cwd, env, {
    progress: options.progress,
    viaTerminal: options.viaTerminal,
    accepted: options.accepted
  })
}
