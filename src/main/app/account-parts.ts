/** Die Konten im Zusammenbau (mehrere-konten/02): Speicher, Ordner und was über laufende Sessions bekannt ist. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { pathPlatformFor } from '../../shared/path-containment'
import type { Session } from '../../shared/session'
import { FIRST_ACCOUNT } from '../../shared/accounts/account'
import { claudeLoginCommands } from '../adapters/claude-account/login-command'
import type { ListedAgent } from '../../shared/sessions/provider-io'
import type { AgentSessions, SessionResult } from '../ports/agent-provider'
import type { CliCalls } from '../ports/agent-cli'
import type { Logger } from '../ports/logger'
import type { Profile } from '../ports/profile'
import type { WindowRegistry } from '../ports/window-registry'
import { createStateSource } from '../page/state-source'
import type { AccountView } from '../../shared/accounts/account'
import type { Accounts } from '../ipc/routes/accounts'
import {
  createAccountLogins,
  createAccounts,
  createAccountStates,
  createUnattendedAccount,
  type ProviderRegistry
} from '../providers'
import type { UnattendedAccount } from '../ports/unattended-account'
import type { NativeSessions, Sessions } from '../sessions'
import type { AccountInstances } from './account-instances'
import type { AppParts } from './app-parts'

type RunningParts = Omit<SessionParts, 'nativeSessions'> & {
  nativeSessions: { overview: Pick<NativeSessions['overview'], 'list'> }
}

interface SessionParts {
  registry: Pick<WindowRegistry, 'environmentPages'>
  sessions: Pick<Sessions, 'environmentSessions'>
  nativeSessions: { overview: Pick<NativeSessions['overview'], 'list' | 'loginChanged'> }
  /** Wie die App eine Session des Kontos nennt (mehrere-konten/03): So zählt keine doppelt. */
  localId?: AgentSessions['localId']
}

/**
 * Wie viele Sessions einer Instanz in den offenen Umgebungen laufen. Ein unbekannter Ort zählt als laufend, damit
 * „Entfernen“ im Zweifel ablehnt; `agents` nennt, was die CLI des Kontos selbst kennt, auch aus
 * anderen Ordnern und fremden Terminals; eine nicht lesbare Liste oder ein nicht lesbarer nativer Verlauf heißt „nicht festzustellen“.
 */
export async function runningSessions(
  id: string,
  { registry, sessions, nativeSessions, localId }: RunningParts,
  agents?: () => Promise<SessionResult<Pick<ListedAgent, 'sessionId'>[]>> | undefined
) {
  const roots = new Set<AbsolutePath>(registry.environmentPages().map(({ environment }) => environment.path))
  const runs = ({ providerId, account, location }: Session) => (account ?? providerId) === id && location !== 'nowhere'
  const listed = await agents?.()
  if (listed && !listed.ok) return undefined
  const nameOf = (sessionId: SessionId) => localId?.(id, sessionId) ?? sessionId
  const found = new Set(listed?.value.map(({ sessionId }) => nameOf(sessionId)))
  for (const root of roots) {
    const native = nativeSessions.overview.list(root)
    if (native.unavailable) return undefined
    for (const session of [...native.sessions, ...(await sessions.environmentSessions(root))])
      if (runs(session)) found.add(nameOf(session.id))
  }
  return found.size
}

type Needs = Pick<AppParts, 'platform' | 'accountFolders'> &
  Pick<ReturnType<AppParts['logged']>, 'accounts'> & {
    log: Pick<Logger, 'info' | 'warn'>
    providers: Pick<ProviderRegistry, 'targets'> & {
      accounts: Pick<AccountInstances, 'sync' | 'agentOf'>
      quota: Pick<ProviderRegistry['quota'], 'forget' | 'limitOf' | 'onRead'>
    }
    /** Der eine Startdienst der App (cli-aufrufe/45), noch ohne Konto. */
    claudeCalls: CliCalls
    preferences: { defaultAccount: UnattendedAccount['of'] }
  }

export function composeAccounts(
  { platform, accountFolders, claudeCalls: calls, accounts, log, providers, preferences }: Needs,
  profile: Pick<Profile, 'accounts'>,
  late: () => SessionParts
): { accounts: Accounts; claudeCalls: CliCalls; unattendedAccount: UnattendedAccount } {
  const changes = createStateSource<[accounts: AccountView[]]>()
  let last = ''
  function show(list: AccountView[]) {
    last = JSON.stringify(list)
    changes.emit(list)
  }
  /** Meldet die Liste nur, wenn sich ein Zustand geändert hat. */
  function refresh() {
    const list = register.list()
    if (JSON.stringify(list) !== last) show(list)
  }
  const states = createAccountStates({
    ids: () => register.list().map(({ id }) => id),
    accessOf: (id) => register.accessOf(id),
    folders: accountFolders,
    signIn: (id) => accounts.signIn(calls, id),
    limitOf: providers.quota.limitOf,
    changed: refresh
  })
  const running = (id: string) =>
    runningSessions(id, late(), () => providers.accounts.agentOf(id)?.sessions.listAgents())
  const register = createAccounts({
    store: profile.accounts,
    folders: accountFolders,
    firstFolder: () => platform.claudeDir(),
    platform: pathPlatformFor(platform.id),
    running,
    hasTarget: (id) => providers.targets().some(({ instanceId }) => instanceId === id),
    stateOf: states.of,
    // Erst die Instanzen, dann melden: `startable` fragt sie.
    changed: () => {
      providers.accounts.sync(register.further())
      show(register.list())
    },
    loginChanged(id) {
      providers.quota.forget(id)
      late().nativeSessions.overview.loginChanged(id)
    },
    log
  })
  /** Die Hilfe der CLI ist für jedes Konto dieselbe; das erste fragt sie, damit keine in einem fremden Ordner läuft. */
  const claudeLogin = claudeLoginCommands(accounts.calls(calls, FIRST_ACCOUNT.id), (id) => accounts.calls(calls, id))
  const logins = createAccountLogins({
    // Bisher ist jedes Konto eines von Claude; ein weiterer Anbieter gibt hier seinen Befehl (mehrere-konten/11).
    commandsOf: (id) => (register.accessOf(id) ? claudeLogin : undefined),
    async running(id) {
      const counts = await Promise.all(register.sharing(id).map(running))
      // Dieselbe Session kann in zwei Konten eines Ordners stehen: nicht zusammenzählen.
      return counts.reduce(
        (most, count) => (most === undefined || count === undefined ? undefined : Math.max(most, count)),
        0
      )
    },
    check: states.check,
    stateOf: (id) => register.list().find((account) => account.id === id)?.state
  })
  accounts.bind(register)
  providers.accounts.sync(register.further())
  providers.quota.onRead(refresh)
  return {
    accounts: { ...register, ...logins, check: states.check, onChanged: changes.on },
    // Aufrufe ohne Konto, etwa die Version, laufen im ersten; `forAccount` gibt die eines bestimmten.
    claudeCalls: accounts.calls(calls, FIRST_ACCOUNT.id),
    // Jeder Start ohne Wahl im Dialog nimmt das Standardkonto des Ordners und weicht nie aus (mehrere-konten/08).
    unattendedAccount: createUnattendedAccount({
      defaultAccount: preferences.defaultAccount,
      stopOf: register.stopOf,
      limitOf: providers.quota.limitOf
    })
  }
}
