/** Der Blick des Fensters, aus dem eine Nachricht kommt. */
import type { WindowConnection } from '../../ports/connection'
import type { WindowGlance } from './agent-operations'

/** Nur für einen Verweis „Bild“; ohne Aufnahme `unavailable`. */
export const glanceFrom =
  (page: WindowConnection, glance: WindowGlance | undefined) =>
  (draft: { references: readonly { kind: string }[] }) => {
    if (!glance || !draft.references.some((ref) => ref.kind === 'glance')) return undefined
    return async () => {
      const shot = await glance(page)
      return 'reason' in shot ? ({ reason: 'unavailable' } as const) : shot
    }
  }
