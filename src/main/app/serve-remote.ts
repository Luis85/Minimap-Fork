/**
 * Die Freigabe am Terminal von `minimap serve --remote` aus Sicht des Kerns (remote-control/146, 369): Er nennt der CLI
 * jeden Stand und führt ihre Aufträge aus: Einschalten und Einladen nacheinander, Geräte und Rechte nacheinander, und
 * „Aus“ sofort. Endet die CLI, fällt ihr Grund für die Freigabe weg; ist sie auch in der App eingeschaltet, läuft sie
 * weiter. Begonnene Arbeit läuft in jedem Fall weiter.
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
  let ended = false
  /** Wie oft ausgeschaltet wurde: Was vorher einschalten wollte, gilt dann nicht mehr. */
  let offs = 0
  function tell(about: Pick<ServedNews, 'to' | 'problem'> = {}): void {
    say({ event: 'remote-state', ...share.state(), ...about })
  }
  const watching = share.watch(() => tell())
  tell()
  return {
    order(order) {
      if (order.do === 'off') offs++
      const before = offs
      const opens = order.do === 'on' || order.do === 'pair'
      const obsolete = () => opens && before !== offs
      async function run(): Promise<void> {
        if (ended) return
        const problem = obsolete() ? undefined : await share.order(order).catch(() => 'failed' as const)
        if (!ended) tell({ to: order.do, ...(problem && !obsolete() && { problem }) })
      }
      void (order.do === 'off' ? run() : serially(opens ? 'sharing' : 'devices', run))
    },
    end() {
      ended = true
      watching.dispose()
      share.dispose()
    }
  }
}
