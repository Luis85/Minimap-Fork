import * as v from 'valibot'
import type { ProviderAuthStatus } from '../../../shared/agent-provider'
import { CLAUDE_AUTH_STATUS } from '../../../shared/cli-calls/claude-runs'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { AgentCliOptions, CliCalls } from '../../ports/agent-cli'
import { probeAuth } from '../claude-native/access'
import { fromSession } from '../session-read'
import type { ClaudeTurnSettings } from './turn-settings'

const authSchema = v.object({
  loggedIn: v.boolean(),
  authMethod: v.optional(v.string()),
  apiProvider: v.optional(v.string())
})

/** Ältere CLIs melden keinen apiProvider. Eine fremde Anmeldung reicht für keinen Startweg. */
function login(stdout: string, exitCode: number) {
  const read = v.safeParse(authSchema, parsedJson(stdout))
  if (!read.success) return 'invalid'
  const { loggedIn, authMethod, apiProvider } = read.output
  if (!loggedIn) return 'signed-out'
  return exitCode === 0 && authMethod === 'claude.ai' && (!apiProvider || apiProvider === 'firstParty')
    ? 'signed-in'
    : 'unconfirmed'
}

export async function claudePrintAuth(calls: Pick<CliCalls, 'start'>, options: AgentCliOptions) {
  const result = await probeAuth(calls, options)
  if ('reason' in result) return result.reason === 'invalid-result' ? 'failed' : result.reason
  const state = login(result.stdout, result.exitCode)
  if (state === 'invalid') return 'failed'
  return state === 'unconfirmed' ? 'signed-out' : state
}

/** Ohne Pipes: `claude auth status --json` mit der Umgebung der Plattform (`claude.sessions`). */
async function authStatus(calls: Pick<CliCalls, 'run'>): Promise<ProviderAuthStatus> {
  const status = await fromSession(() => calls.run('claude.sessions', { values: CLAUDE_AUTH_STATUS }))
  if (!status.ok || 'reason' in status.value) return 'unavailable'
  const state = login(status.value.stdout, status.value.exitCode)
  return state === 'signed-in' || state === 'signed-out' ? state : 'unknown'
}

const printAuthStates: Partial<Record<Awaited<ReturnType<typeof claudePrintAuth>>, ProviderAuthStatus>> = {
  'signed-in': 'signed-in',
  'signed-out': 'signed-out',
  'not-installed': 'unavailable',
  unsupported: 'unavailable'
}

export async function claudeAuthStatus(calls: CliCalls, settings?: ClaudeTurnSettings): Promise<ProviderAuthStatus> {
  if (!calls.pipes) return authStatus(calls)
  if (settings && !(await settings.available().catch(() => false))) return 'unavailable'
  const state = await claudePrintAuth(calls, {
    deadline: Date.now() + 10_000,
    signal: new AbortController().signal
  })
  return printAuthStates[state] ?? 'unknown'
}
