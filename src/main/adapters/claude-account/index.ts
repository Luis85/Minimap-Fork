/**
 * Der Startdienst eines Kontos (mehrere-konten/04, ADR 0037): legt jedem Aufruf eines weiteren Kontos seinen
 * Konfigurationsordner als `CLAUDE_CONFIG_DIR` bei (Eintrag `config-dir` im Katalog). Das erste Konto erbt die Umgebung
 * unverändert (D12). Den Zugang fragt jeder Aufruf neu; ein entferntes Konto startet nichts (`account-missing`) und
 * fällt nie auf das erste zurück.
 *
 * Dazu die Zugangsprüfung vor dem Start (Q11, D4). Sie entfernt keine Variable und wählt kein anderes Konto. Einen
 * Zwischenspeicher hat sie nicht: Er verdeckte einen Wechsel der Anmeldung zwischen zwei Starts.
 */
import { FIRST_ACCOUNT } from '../../../shared/accounts/account'
import { CLAUDE_AUTH_STATUS } from '../../../shared/cli-calls/claude-runs'
import { CONFIG_FOLDER_VARIABLE } from '../../../shared/cli-calls/config-folder'
import { refusalFailure } from '../../../shared/cli-calls/refusal'
import type { CallRequest } from '../../../shared/cli-calls/types'
import { claudeLogin } from '../../../shared/claude/login'
import type { Failure } from '../../../shared/failure'
import { messages } from '../../../shared/i18n/current'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { AccountGate, ClaudeAccounts, CliCalls } from '../../ports/agent-cli'
import { claudeAccountId } from './account-id'
export { accountPlatform } from './platform'

/** So lange wartet ein Start auf `claude auth status`; danach startet er nicht. */
const ACCESS_LIMIT = 15_000

const missing = { reason: 'account-missing' } as const

/** `undefined`, wenn der Aufruf scheitert oder zu lange dauert. */
async function limited<T>(work: Promise<T>): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ACCESS_LIMIT)
  })
  try {
    return await Promise.race([work, late])
  } catch {
    return undefined
  } finally {
    clearTimeout(timer)
  }
}

export function accountCalls(calls: CliCalls, gate: AccountGate, id: string): CliCalls {
  function bound(request: CallRequest): CallRequest | undefined {
    const account = gate.accessOf(id)
    if (!account || account.inherited) return account && request
    return { ...request, env: { ...request.env, [CONFIG_FOLDER_VARIABLE]: account.folder } }
  }
  const admit = (accountId: string | undefined) => gate.admit(id, accountId)
  const run: CliCalls['run'] = async (path, given, options) => {
    const request = bound(given)
    return request ? calls.run(path, request, options) : missing
  }

  async function checkStart(path: string, cwd: string): Promise<Failure | undefined> {
    const env = calls.overrides(path).env ?? []
    const request = { values: CLAUDE_AUTH_STATUS, overrides: { env } }
    const result = await limited(run('claude.sessions', request, { cwd, timing: 'auth' }))
    if (!result) return refusalFailure('access-unknown')
    if ('reason' in result) return refusalFailure(result.reason)
    const login = claudeLogin(parsedJson(result.stdout), result.exitCode)
    if (login.state === 'signed-out') return { kind: 'signed-out', message: messages().failures.common.signedOut }
    if (login.state === 'other-access') return refusalFailure('other-access')
    if (login.state !== 'signed-in') return refusalFailure('access-unknown')
    const stop = admit(login.identity && claudeAccountId(login.identity))
    return stop && refusalFailure(stop)
  }

  return {
    ...calls,
    async start(path, given, options, stdout) {
      const request = bound(given)
      return request ? calls.start(path, request, options, stdout) : missing
    },
    run,
    terminal(path, given) {
      const request = bound(given)
      return request ? calls.terminal(path, request) : missing
    },
    admit,
    checkStart,
    forAccount: (other) => accountCalls(calls, gate, other)
  }
}

/**
 * Die Konten für den Zusammenbau. Ihr Register entsteht erst nach den Teilen der Plattform (`composeAccounts` bindet
 * es); bis dahin liest nur das erste Konto, etwa die Prüfung des Autopiloten, und keins startet.
 */
export function claudeAccounts(): ClaudeAccounts {
  let bound: AccountGate | undefined
  const gate: AccountGate = {
    accessOf: (id) =>
      bound ? bound.accessOf(id) : id === FIRST_ACCOUNT.id ? { folder: '', inherited: true } : undefined,
    admit: (id, accountId) => (bound ? bound.admit(id, accountId) : 'account-missing'),
    readable: (id) => (bound ? bound.readable(id) : id === FIRST_ACCOUNT.id)
  }
  return {
    bind(register) {
      bound = register
    },
    calls: (calls, id) => accountCalls(calls, gate, id),
    readable: gate.readable,
    folderOf(id) {
      const account = gate.accessOf(id)
      return account?.inherited ? undefined : account?.folder
    }
  }
}
