import { failureOf } from '../../../shared/failure'
import { attachCommand } from '../claude-cli'
import { fromSession, sessionReadSupport } from '../session-read'
import type { AgentProvider, AgentSessions } from '../../ports/agent-provider'
import type { ClaudeCli } from '../../ports/claude-cli'
import type { CliCalls } from '../../ports/agent-cli'
import type { ClaudeData } from '../../ports/claude-data'
import { createBackgroundTurns } from './background-turns'
import { claudeAuthStatus } from './auth'
import { claudeTurns } from './turns'
import type { ClaudeTurnSettings } from './turn-settings'
import type { PromptText } from '../../../shared/prompts/compose'
export { claudeTurnSettings } from './turn-settings'

export function claudeProvider(
  calls: CliCalls,
  cli: ClaudeCli,
  data: ClaudeData,
  turnSettings?: ClaudeTurnSettings,
  promptText?: PromptText,
  /** Die Instanz (mehrere-konten/04); `calls`, `cli`, `data` und `turnSettings` gehören zu ihrem Konto. */
  id = 'claude'
): AgentProvider & { sessions: AgentSessions } {
  const {
    listSessions,
    settingsVariables: _settingsVariables,
    bypassDisclaimerAccepted: _bypassDisclaimerAccepted,
    claudeDefaults: _claudeDefaults,
    ...metadata
  } = data
  const print = calls.pipes
  return {
    id,
    authStatus: () => claudeAuthStatus(calls, turnSettings),
    ...(print && turnSettings ? { turns: claudeTurns(calls, turnSettings, promptText) } : {}),
    sessions: {
      ...(print && turnSettings ? { backgroundTurns: createBackgroundTurns(calls, turnSettings) } : {}),
      listAgents: (options) => fromSession(() => cli.listAgents(options)),
      ...(cli.checkStart && { checkStart: cli.checkStart }),
      startInBackground: (...args) => cli.startInBackground(...args),
      resumeInBackground: (...args) => cli.resumeInBackground(...args),
      attach(attachId, cwd) {
        try {
          return { ok: true, value: attachCommand(calls, attachId, cwd) }
        } catch (error) {
          return { ok: false, failure: failureOf(error) }
        }
      },
      stop: (attachId) => fromSession(() => cli.stop(attachId)),
      remove: (attachId) => fromSession(() => cli.remove(attachId)),
      ...sessionReadSupport(listSessions, cli, metadata)
    }
  }
}
