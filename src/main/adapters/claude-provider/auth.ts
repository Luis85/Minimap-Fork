import type { ProviderAuthStatus } from '../../../shared/agent-provider'
import { CLAUDE_AUTH_STATUS } from '../../../shared/cli-calls/claude-runs'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { Refused } from '../../../shared/file-problem'
import type { CliCalls } from '../../ports/agent-cli'
import type { ProviderGap } from '../../ports/agent-provider'
import { claudeLogin, type ClaudeLogin } from '../../../shared/claude/login'
import { probeLogin } from '../claude-native/access'
import { fromSession } from '../session-read'
import type { ClaudeTurnSettings } from './turn-settings'

const shown = ({ state }: ClaudeLogin): ProviderAuthStatus => (state === 'invalid' ? 'unknown' : state)

/** Ohne Pipes: `claude auth status --json` mit der Umgebung der Plattform (`claude.sessions`). */
async function authStatus(calls: Pick<CliCalls, 'run'>): Promise<ProviderAuthStatus> {
  const status = await fromSession(() => calls.run('claude.sessions', { values: CLAUDE_AUTH_STATUS }))
  if (!status.ok || 'reason' in status.value) return 'unavailable'
  return shown(claudeLogin(parsedJson(status.value.stdout), status.value.exitCode))
}

/** Die Anmeldung in der Umgebung der Turns, oder warum es dort gar nicht geht. */
async function readLogin(
  calls: CliCalls,
  settings?: ClaudeTurnSettings
): Promise<ProviderAuthStatus | Refused<ProviderGap>> {
  if (settings && !(await settings.available().catch(() => false))) return { reason: 'settings-locked' }
  const read = await probeLogin(calls, { deadline: Date.now() + 10_000, signal: new AbortController().signal })
  if ('login' in read) return shown(read.login)
  if (read.reason === 'unsupported') return { reason: 'program-incompatible' }
  return read.reason === 'not-installed' ? { reason: 'not-installed' } : 'unknown'
}

/** Nur eine Anzeige, in der Umgebung der Turns: Sie bindet kein Konto (`admit`), das tut erst ein Start. */
export async function claudeAuthStatus(calls: CliCalls, settings?: ClaudeTurnSettings): Promise<ProviderAuthStatus> {
  if (!calls.pipes) return authStatus(calls)
  const read = await readLogin(calls, settings)
  return typeof read === 'string' ? read : 'unavailable'
}

/** Warum `claudeAuthStatus` `unavailable` meldet; ohne Pipes nicht feststellbar. */
export async function claudeGap(calls: CliCalls, settings?: ClaudeTurnSettings): Promise<ProviderGap | undefined> {
  const read = calls.pipes ? await readLogin(calls, settings) : 'unknown'
  return typeof read === 'string' ? undefined : read.reason
}
