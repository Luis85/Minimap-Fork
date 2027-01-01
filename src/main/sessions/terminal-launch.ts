import type { SessionRecord } from '../../shared/sessions/session-record'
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

async function launchPrepared(
  dependencies: NewSessionDependencies,
  filled: StartInput,
  cwd: AbsolutePath,
  env: Readonly<Record<string, string>> | undefined,
  options: LaunchOptions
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

interface LaunchOptions {
  configs: StartTools['configs']
  progress: (phase: StartPhase) => void
  viaTerminal: RunInTerminal | undefined
  accepted?: ReturnType<typeof backgroundWriter>['accepted'] | undefined
}
function reserveTerminal(
  dependencies: NewSessionDependencies,
  filled: StartInput,
  direct: boolean,
  place: SessionRecord['place']
) {
  const handle = direct ? dependencies.createSessionId?.() : undefined
  return dependencies.terminals.prepareSession({
    direct,
    place,
    provider: filled.providerId ?? DEFAULT_PROVIDER_ID,
    account: filled.account,
    request: dependencies.request,
    starter: dependencies.starter,
    ...(handle && { handle })
  })
}

/** Erst reservieren, dann starten. Ein abgerissener Start bleibt bis zum Beleg im Register. */
export async function launchRegistered(
  dependencies: NewSessionDependencies,
  filled: StartInput,
  env: Readonly<Record<string, string>> | undefined,
  {
    direct,
    place,
    configs,
    progress,
    viaTerminal,
    accepted
  }: LaunchOptions & { direct: boolean; place: SessionRecord['place'] }
): Promise<StartedOutcome> {
  const ticket = reserveTerminal(dependencies, filled, direct, place)
  const { cwd } = place
  if ('reason' in ticket)
    return ticket.reason === 'busy'
      ? { failure: { kind: 'busy', message: messages().nativeChat.writer.busy } }
      : { failure: { kind: 'not-started', message: messages().failures.newSession.storage } }
  const prepared = direct ? { ...dependencies, createSessionId: () => ticket.id } : dependencies
  const started = await launchPrepared(prepared, filled, cwd, env, {
    configs,
    progress,
    viaTerminal,
    accepted(id) {
      ticket.accepted(id)
      return accepted?.(id)
    }
  }).catch((error: unknown) => {
    ticket.failed(!direct)
    throw error
  })
  if ('failure' in started) {
    ticket.failed()
    return started
  }
  if (!ticket.confirm(started.sessionId))
    return { failure: { kind: 'not-started', message: messages().failures.newSession.storage } }
  if ('directCommand' in started)
    return { ...started, directCommand: { ...started.directCommand, abandon: () => ticket.failed() } }
  return started
}
