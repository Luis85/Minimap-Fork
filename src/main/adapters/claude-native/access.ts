import * as v from 'valibot'
import type { NativeConnection } from '../../../shared/sessions/native-provider'
import { accountId, type NativeReason } from '../../../shared/sessions/native-values'
import { parsedJson } from '../../../shared/workflow/repo-config'
import { claudeLogin } from '../../../shared/claude/login'
import { claudeAccountId } from '../claude-account/account-id'
import { CLAUDE_AUTH_STATUS } from '../../../shared/cli-calls/claude-runs'
import { isCliCallRefusal, stopReasonOf, type CallValues } from '../../../shared/cli-calls/types'
import type { AgentCliOptions, CliCalls } from '../../ports/agent-cli'
import type { ClaudeProcess } from '../../ports/claude-cli'
import type { NativePrintResult } from './request'

/** Proben und Anmeldung über den Startdienst (`claude.probe`, cli-aufrufe/03). */
export type Probes = Pick<CliCalls, 'start'> & Partial<Pick<CliCalls, 'overrides' | 'admit'>>
/** Wie die Plattform `claude -p` startet; der Startdienst kommt darüber (`claudeAgentCli`). */
export type Print = NonNullable<ClaudeProcess['printClaude']>

/** Eine Probe; ein Aufruf, der sich nicht zusammensetzen lässt, startet nicht und behält seinen Grund (cli-aufrufe/08). */
export async function probePrint(
  probes: Probes,
  values: CallValues,
  options: AgentCliOptions,
  stdout: (text: string) => void
): Promise<NativePrintResult> {
  const result = await probes.start('claude.probe', { values }, options, stdout)
  return isCliCallRefusal(result) ? { reason: stopReasonOf(result.reason) } : result
}

// Der Startdienst startet `claude -p` nur direkt aufgelöst in einer gefilterten Umgebung.
// --bare würde die Anmeldung des Nutzers abschalten und einen API-Schlüssel verlangen.
// Mit `--setting-sources ''` lädt Claude Code 2.1.353 keine CLAUDE.md, Skills, Plugins oder Hooks des Nutzers (Messung
// in `.scratch/agenten-zugriff/research/codex-messung/ergebnis.md`). Proben und Anmeldung laufen mit `--safe-mode`,
// wenn `cli-calls.json` ihn setzt (Q29); ihr Aufruf steht im Aufrufkatalog (`shared/cli-calls/claude-runs.ts`).
const subscription = v.object({
  apiProvider: v.literal('firstParty'),
  subscriptionType: v.picklist(['pro', 'max', 'team', 'enterprise']),
  email: v.pipe(v.string(), v.trim(), v.email()),
  orgId: v.pipe(v.string(), v.trim(), v.nonEmpty())
})
function unavailable(reason: NativeReason): NativeConnection {
  if (reason === 'not-installed') return { state: 'missing', subscription: false, reason }
  if (reason === 'incompatible' || reason === 'unsupported')
    return { state: 'incompatible', subscription: false, reason }
  if (reason === 'signed-out') return { state: 'sign-in-required', subscription: false, reason }
  return { state: 'unavailable', subscription: false, reason }
}
function account(data: unknown, exitCode: number): NativeConnection {
  const { state } = claudeLogin(data, exitCode)
  if (state === 'invalid') return unavailable('invalid-result')
  if (state === 'unconfirmed') return unavailable(exitCode === 0 ? 'not-entitled' : 'unavailable')
  if (state !== 'signed-in') return unavailable(state)
  const sub = v.safeParse(subscription, data)
  if (!sub.success) return unavailable('not-entitled')
  return { state: 'ready', subscription: true, accountId: v.parse(accountId, claudeAccountId(sub.output)) }
}

/** Auch bei geteilten Blöcken darf ein abgeschnittener JSON-Präfix keine Anmeldung bestätigen. */
export async function probeAuth(print: Probes, options: AgentCliOptions) {
  const limit = 16 * 1024
  let stdout = ''
  const result = await probePrint(print, CLAUDE_AUTH_STATUS, options, (part) => {
    stdout += part.slice(0, limit + 1 - stdout.length)
  })
  if ('reason' in result) return result
  if (stdout.length > limit) return { reason: 'invalid-result' } as const
  return { stdout, exitCode: result.exitCode }
}

export async function checkAccess(
  print: Probes | undefined,
  available: () => Promise<boolean>,
  signal: AbortSignal,
  cwd?: string
): Promise<NativeConnection> {
  if (!print) return unavailable('not-installed')
  try {
    if (!(await available())) return unavailable('permission-required')
    const result = await probeAuth(print, { cwd, deadline: Date.now() + 10000, signal })
    if ('reason' in result) return unavailable(result.reason)
    if (result.exitCode !== 0 && !result.stdout.trim()) return unavailable('incompatible')
    return account(parsedJson(result.stdout), result.exitCode)
  } catch {
    return unavailable('unavailable')
  }
}

/** Wie `checkAccess`, vor einem Start: Das Konto des Startdiensts muss zur Anmeldung passen (mehrere-konten/04, D4). */
export async function checkStartAccess(...[print, ...rest]: Parameters<typeof checkAccess>): Promise<NativeConnection> {
  const connection = await checkAccess(print, ...rest)
  const stop = connection.state === 'ready' ? print?.admit?.(connection.accountId) : undefined
  return stop ? unavailable(stop) : connection
}
