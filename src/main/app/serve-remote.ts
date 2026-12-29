/**
 * Die Freigabe am Terminal von `minimap serve --remote` aus Sicht des Kerns (remote-control/146, 369): Er nennt der CLI
 * jeden Stand und führt ihre Aufträge aus, einen nach dem anderen. Endet die CLI, fällt ihr Grund für die Freigabe weg;
 * ist sie auch in der App eingeschaltet, läuft sie weiter. Begonnene Arbeit läuft in jedem Fall weiter.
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
    say({ event: 'remote-state', ...share.state(), ...about })
  }
  const watching = share.watch(() => tell())
  tell()
  return {
    order: (order) =>
      void serially('order', async () => {
        const problem = await share.order(order).catch(() => 'failed' as const)
        tell({ to: order.do, ...(problem && { problem }) })
      }),
    end() {
      watching.dispose()
      share.dispose()
    }
  }
}
