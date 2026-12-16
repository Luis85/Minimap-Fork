/** Der Systemmonitor (systemmonitor/01): Abo des Fensters, solange seine Seite sichtbar ist. */
import { monitor } from '../../../shared/contract/monitor'
import type { Disposable } from '../../ports/disposable'
import type { SystemMonitor } from '../../system-monitor'
import type { AppRouter } from '../sender'

export function routeMonitor(router: AppRouter, systemMonitor: Pick<SystemMonitor, 'watch' | 'unwatch'>): Disposable {
  return router.area(monitor, {
    watch: (_input, sender) => systemMonitor.watch(sender),
    unwatch: (_input, sender) => systemMonitor.unwatch(sender)
  })
}
