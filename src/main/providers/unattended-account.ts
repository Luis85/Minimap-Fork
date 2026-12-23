/**
 * Das Konto für alles, was Minimap ohne Wahl im Dialog mit Claude startet (mehrere-konten/08, Q3): immer das
 * Standardkonto des Ordners. Ist es nicht bereit, wartet der Lauf mit dem Grund; ein anderes Konto nimmt er nie.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { AccountStop } from '../../shared/cli-calls/types'
import type { AccountLimit } from '../../shared/provider-quota'
import type { InstanceId } from '../../shared/sessions/provider-target'

/** Warum in einem Konto gerade nichts beginnt; `open`: Der Anbieter nannte keinen Zeitpunkt für das Ende des Limits. */
export type AccountHold = { reason: AccountStop } | { reason: 'rate-limited'; open: boolean }

export interface UnattendedAccount {
  /** Das Standardkonto des Ordners, auch ein entferntes; `undefined`: nicht lesbar, dann startet nichts. */
  of(root: AbsolutePath): InstanceId | undefined
  /** Was gegen einen Start in genau diesem Konto spricht, ohne die CLI zu fragen; die Anmeldung prüft der Start selbst. */
  hold(account: InstanceId | undefined): Promise<AccountHold | undefined>
}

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
