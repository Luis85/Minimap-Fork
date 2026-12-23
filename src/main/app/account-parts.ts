/** Die Konten im Zusammenbau (mehrere-konten/02): Speicher, Ordner und was über laufende Sessions bekannt ist. */
import type { AbsolutePath } from '../../shared/brands'
import { pathPlatformFor } from '../../shared/path-containment'
import type { Session } from '../../shared/session'
import type { Logger } from '../ports/logger'
import type { Profile } from '../ports/profile'
import type { WindowRegistry } from '../ports/window-registry'
import { createStateSource } from '../page/state-source'
import type { AccountView } from '../../shared/accounts/account'
import type { Accounts } from '../ipc/routes/accounts'
import { createAccounts, type ProviderRegistry } from '../providers'
import type { NativeSessions, Sessions } from '../sessions'
import type { AppParts } from './app-parts'

interface SessionParts {
  registry: Pick<WindowRegistry, 'environmentPages'>
  sessions: Pick<Sessions, 'environmentSessions'>
  nativeSessions: { overview: Pick<NativeSessions['overview'], 'list'> }
}

/**
 * Wie viele Sessions einer Instanz in den offenen Umgebungen laufen. Ein unbekannter Ort zählt als laufend, damit
 * „Entfernen“ im Zweifel ablehnt; ein nicht lesbarer nativer Verlauf heißt „nicht festzustellen“. Sessions eines
 * weiteren Kontos aus einem fremden Terminal liest erst mehrere-konten/03.
 */
export async function runningSessions(id: string, { registry, sessions, nativeSessions }: SessionParts) {
  const roots = new Set<AbsolutePath>(registry.environmentPages().map(({ environment }) => environment.path))
  const runs = ({ providerId, location }: Session) => providerId === id && location !== 'nowhere'
  let count = 0
  for (const root of roots) {
    const native = nativeSessions.overview.list(root)
    if (native.unavailable) return undefined
    count += [...native.sessions, ...(await sessions.environmentSessions(root))].filter(runs).length
  }
  return count
}

export function composeAccounts(
  { platform, accountFolders }: Pick<AppParts, 'platform' | 'accountFolders'>,
  profile: Pick<Profile, 'accounts'>,
  log: Pick<Logger, 'info' | 'warn'>,
  providers: Pick<ProviderRegistry, 'targets'>,
  late: () => SessionParts
): Accounts {
  const changes = createStateSource<[accounts: AccountView[]]>()
  const register = createAccounts({
    store: profile.accounts,
    folders: accountFolders,
    firstFolder: () => platform.claudeDir(),
    platform: pathPlatformFor(platform.id),
    running: (id) => runningSessions(id, late()),
    hasTarget: (id) => providers.targets().some(({ instanceId }) => instanceId === id),
    changed: changes.emit,
    log
  })
  return { ...register, onChanged: changes.on }
}
