/**
 * Das Konto für alles, was Minimap ohne Wahl im Dialog mit Claude startet (mehrere-konten/08, Q3): immer das
 * Standardkonto des Ordners. Ist es nicht bereit, wartet der Lauf mit dem Grund; ein anderes Konto nimmt er nie.
 */
import type { AccountStop } from '../../shared/cli-calls/types'
import type { AccountLimit } from '../../shared/provider-quota'
import type { InstanceId } from '../../shared/sessions/provider-target'
import type { UnattendedAccount } from '../ports/unattended-account'

export function createUnattendedAccount({
  defaultAccount,
  stopOf,
  limitOf
}: {
  defaultAccount: UnattendedAccount['of']
  stopOf(id: string): Promise<AccountStop | undefined>
  limitOf(id: InstanceId): AccountLimit | undefined
}): UnattendedAccount {
  return {
    of: defaultAccount,
    async hold(account) {
      if (!account) return { reason: 'account-missing' }
      const stop = await stopOf(account)
      if (stop) return { reason: stop }
      const limit = limitOf(account)
      return limit && { reason: 'rate-limited', open: limit.until === undefined }
    }
  }
}
