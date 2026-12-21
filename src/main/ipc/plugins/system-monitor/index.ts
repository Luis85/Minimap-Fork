/**
 * Haupt-Teil des Systemmonitors (erweiterungen/04): Er baut seinen Dienst selbst aus den Ports `processMetrics` und
 * `systemProcesses` und aus Teilen des Kerns; der Zusammenbau kennt den Systemmonitor nicht. Der Dienst misst erst,
 * wenn eine Seite das Abo beginnt (Q17), und mit dem Fenster endet sein Abo. Der Dienst gehört dem Bereich der
 * Erweiterung: Abgeschaltet endet jedes Messen, eingeschaltet entsteht ein neuer Dienst (Q11).
 *
 * `system-monitor.pressure-changed` (architecture/127) entsteht hier: Der Dienst sagt, wenn die Stufe der Last
 * wechselt, die Erweiterung meldet es mit ihrem `scope`. Abgeschaltet misst und meldet sie nichts.
 */
import { systemMonitorPlugin } from '../../../../shared/plugins/system-monitor'
import type { ConnectionScopes } from '../../../page/connection-scope'
import type { Logger } from '../../../ports/logger'
import type { ProcessMetrics } from '../../../ports/process-metrics'
import type { SystemProcesses } from '../../../ports/system-processes'
import type { WindowRegistry } from '../../../ports/window-registry'
import { createSystemMonitor } from '../../../system-monitor'
import type { Terminals } from '../../../terminal'
import { routeMonitor } from '../../routes/monitor'
import { defineMainPlugin } from '../define'

/** Was der Teil aus dem Zusammenbau braucht; `routeAll` prüft beim Übersetzen, dass `RouteDependencies` es hat. */
interface MonitorParts {
  /** Seine Ports: Nur er braucht sie, darum stehen sie im Bündel der Erweiterungen (erweiterungen/05). */
  ports: {
    processMetrics: ProcessMetrics
    systemProcesses: SystemProcesses
  }
  terminals: Pick<Terminals, 'processTrees' | 'terminalToShow'>
  registry: Pick<WindowRegistry, 'environmentOf' | 'focusPage' | 'pageShown'>
  scopes: Pick<ConnectionScopes, 'scopeOf'>
  log: Pick<Logger, 'error'>
}

export function systemMonitorMain(openMonitor: () => import('../../../diagnostics').MonitorAccess) {
  return defineMainPlugin(systemMonitorPlugin, {
    provides: (parts: MonitorParts, _used, scope) =>
      scope.own(
        createSystemMonitor({
          access: scope.own(openMonitor()),
          metrics: parts.ports.processMetrics,
          system: parts.ports.systemProcesses,
          terminals: parts.terminals,
          registry: parts.registry,
          scopeOf: parts.scopes.scopeOf,
          log: parts.log,
          pressureChanged: (level) => void scope.publish('system-monitor.pressure-changed', { level })
        })
      ),
    routes: (router, _parts: MonitorParts, { provided }) => ({ monitor: routeMonitor(router, provided) })
  })
}
