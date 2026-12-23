/**
 * Das Konto, in dem `minimap autopilot` startet (mehrere-konten/08): das Standardkonto des Ordners aus dem Profil, dieselbe
 * Wahl wie im Fenster. Die Prüfung vor dem Start läuft, bevor der Zusammenbau steht, und liest darum selbst.
 */
import { FIRST_ACCOUNT } from '../../shared/accounts/account'
import { defaultAccountOf } from '../../shared/accounts/instance'
import type { AbsolutePath } from '../../shared/brands'
import { refusalFailure } from '../../shared/cli-calls/refusal'
import type { Failure } from '../../shared/failure'
import { pathPlatformFor } from '../../shared/path-containment'
import { targets } from '../../shared/provider-settings'
import type { Logger } from '../ports/logger'
import type { Profile } from '../ports/profile'
import type { StartCheck } from '../ports/agent-cli'
import { createAccounts } from '../providers'
import type { AppParts } from './app-parts'

export interface CommandAccount {
  /** Der Ordner eines weiteren Kontos; `undefined`: das erste, es erbt die Umgebung (D12). */
  folder: string | undefined
  /** Was gegen einen Start in genau diesem Konto spricht; nie fragt es ersatzweise ein anderes. */
  check(logged: ReturnType<AppParts['logged']>, start: StartCheck): Promise<Failure | undefined>
}

export function commandAccount(
  { accountFolders, platform }: Pick<AppParts, 'accountFolders' | 'platform'>,
  profile: Pick<Profile, 'accounts' | 'providers'>,
  root: AbsolutePath,
  log: Logger
): CommandAccount {
  const settings = profile.providers.load(root, () => targets.background)
  const id = settings && defaultAccountOf(settings)
  const missing = { folder: undefined, check: async () => refusalFailure('account-missing') }
  if (!id) return missing
  if (id === FIRST_ACCOUNT.id)
    return { folder: undefined, check: async ({ agentProvider }, start) => agentProvider.sessions.checkStart?.(start) }
  const register = createAccounts({
    store: profile.accounts,
    folders: accountFolders,
    firstFolder: () => platform.claudeDir(),
    platform: pathPlatformFor(platform.id),
    // Eintragen und Entfernen gibt es hier nicht, nur die Prüfung.
    running: async () => undefined,
    hasTarget: () => true,
    changed: () => {},
    log
  })
  const access = register.accessOf(id)
  if (!access) return missing
  const { folder } = access
  return {
    folder,
    async check({ accounts, accountAgent }, start) {
      accounts.bind(register)
      const agent = accountAgent?.({ id, folder })
      try {
        return agent ? await agent.sessions.checkStart?.(start) : refusalFailure('account-missing')
      } finally {
        agent?.dispose?.()
      }
    }
  }
}
