import type { ProviderAuthStatus } from '../../../shared/agent-provider'
import { CLAUDE_AUTH_STATUS } from '../../../shared/cli-calls/claude-runs'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { AgentCliOptions, CliCalls } from '../../ports/agent-cli'
import { claudeLogin } from '../../../shared/claude/login'
import { claudeAccountId } from '../claude-account/account-id'
import { probeAuth } from '../claude-native/access'
import { fromSession } from '../session-read'
import type { ClaudeTurnSettings } from './turn-settings'

/**
 * Die Anmeldung in der Umgebung der Turns. Ein Startdienst mit Konto (`admit`) lässt nur die Anmeldung dieses Kontos zu
 * (mehrere-konten/04); jede andere Zugangsart reicht für keinen Startweg.
 */
export async function claudePrintAuth(
  calls: Pick<CliCalls, 'start'> & Partial<Pick<CliCalls, 'admit'>>,
  options: AgentCliOptions
) {
  const result = await probeAuth(calls, options)
  if ('reason' in result) return result.reason === 'invalid-result' ? 'failed' : result.reason
  const login = claudeLogin(parsedJson(result.stdout), result.exitCode)
  if (login.state === 'invalid') return 'failed'
  if (login.state === 'unconfirmed') return 'signed-out'
  if (login.state !== 'signed-in') return login.state
  return calls.admit?.(login.identity && claudeAccountId(login.identity)) ?? 'signed-in'
}

/** Ohne Pipes: `claude auth status --json` mit der Umgebung der Plattform (`claude.sessions`). */
async function authStatus(calls: Pick<CliCalls, 'run'>): Promise<ProviderAuthStatus> {
  const status = await fromSession(() => calls.run('claude.sessions', { values: CLAUDE_AUTH_STATUS }))
  if (!status.ok || 'reason' in status.value) return 'unavailable'
  const { state } = claudeLogin(parsedJson(status.value.stdout), status.value.exitCode)
  return state === 'signed-in' || state === 'signed-out' ? state : 'unknown'
}

const printAuthStates: Partial<Record<Awaited<ReturnType<typeof claudePrintAuth>>, ProviderAuthStatus>> = {
  'signed-in': 'signed-in',
  'signed-out': 'signed-out',
  'other-access': 'signed-out',
  'not-installed': 'unavailable',
  unsupported: 'unavailable'
}

export async function claudeAuthStatus(calls: CliCalls, settings?: ClaudeTurnSettings): Promise<ProviderAuthStatus> {
  if (!calls.pipes) return authStatus(calls)
  if (settings && !(await settings.available().catch(() => false))) return 'unavailable'
  // Nur eine Anzeige: Sie bindet kein Konto (`admit`), das tut erst ein Start.
  const state = await claudePrintAuth(
    { start: calls.start },
    {
      deadline: Date.now() + 10_000,
      signal: new AbortController().signal
    }
  )
  return printAuthStates[state] ?? 'unknown'
}
