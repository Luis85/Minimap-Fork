/**
 * Die Freigabe von `minimap serve --remote` aus Sicht des Kerns (remote-control/146): Er nennt der CLI jeden Stand der
 * Geräte und führt ihre Aufträge aus, einen nach dem anderen. Endet die CLI, endet die Freigabe: Ohne Terminal könnte
 * niemand mehr ein Gerät entfernen. Begonnene Arbeit läuft weiter.
 */
import type { ServedNews, ServedOrder } from '../../shared/agent-api/core-remote'
import { createSerially } from '../../shared/util/serially'
import type { ServedShare } from '../ports/served-share'

export interface RemoteTerminal {
  order(order: ServedOrder): void
  end(): void
}

export function remoteTerminal(share: ServedShare, say: (news: ServedNews) => void): RemoteTerminal {
  const serially = createSerially()
  function tell(about: Pick<ServedNews, 'to' | 'problem'> = {}): void {
    const state = share.state()
    if (state) say({ event: 'remote-state', ...state, ...about })
  }
  const watching = share.watch(() => tell())
  tell()
  return {
    order: (order) =>
      void serially('order', async () => {
        const problem = await share.order(order).catch(() => 'closed' as const)
        tell({ to: order.do, ...(problem && { problem }) })
      }),
    end() {
      watching.dispose()
      share.dispose()
    }
  }
}
