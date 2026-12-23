import { AUTOPILOT_PATH } from '../../shared/autopilot/autopilot-profile'
import { trust } from './autopilot-project'
import { gitStartChecks } from '../ipc/plugins/git-assembly'
import type { Logger } from '../ports/logger'
import type { AccountPlace } from '../ports/agent-cli'
import type { AppParts } from './app-parts'

export const exitCodes = { git: 3, claude: 4, auth: 5, trust: 6, offline: 7, locked: 8 } as const
const checks = ['git', 'claude', 'auth', 'trust', 'offline', 'locked'] as const
type Problem = keyof typeof exitCodes
export async function checkStart(probes: Record<Problem, () => Promise<boolean>>): Promise<Problem | undefined> {
  for (const reason of checks) {
    try {
      if (!(await probes[reason]())) return reason
    } catch {
      return reason
    }
  }
  return undefined
}

/** `account`: das weitere Konto des Starts; ohne Angabe das erste. Vertrauen in einen Ordner gilt je Konto. */
export function inspectStart(
  parts: AppParts,
  root: string,
  directory: string,
  log: Logger,
  account?: Pick<AccountPlace, 'folder'>
) {
  return checkStart({
    git: async () => (await parts.platform.gitSupport?.check())?.state === 'ready',
    // Die Programmsuche von Claude (cli-aufrufe/07), wie beim Start der App.
    claude: async () => (await parts.agentPrograms.find('claude')) !== undefined,
    // Dieselbe Frage wie vor dem Start: jede Zugangsart gilt, eine nicht lesbare Anmeldung hält nichts auf (D14).
    auth: async () => {
      const { sessions } = parts.logged(log).agentProvider
      return !(await sessions.checkStart?.({ path: AUTOPILOT_PATH, cwd: root, unattended: true }))
    },
    trust: () => trust(parts, root, account),
    offline: gitStartChecks(parts, root).reachable,
    locked: async () => {
      const locks = parts.autopilotLocks?.(directory)
      if (!locks) return false
      try {
        return !locks.busy(root)
      } finally {
        locks.dispose()
      }
    }
  })
}
