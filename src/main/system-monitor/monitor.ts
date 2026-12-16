/**
 * Der Systemmonitor im Hauptprozess (systemmonitor/01, Spec Q28): misst je
 * Fenster alle 2 s, solange dessen Seite „Systemmonitor“ sichtbar ist, und
 * schickt den Stand als `monitor.snapshot`. Ohne Abo misst er nichts: Die
 * Seite meldet sich ab, wenn sie schließt oder das Fenster verborgen ist; mit
 * dem Fenster endet das Abo von selbst. Nichts landet auf der Platte; den
 * Verlauf von 60 s hält die Seite.
 *
 * Die Schleife ist `poll` (technik/167). Jede Messung ist ein neuer Stand
 * (`same` immer falsch), so bleibt es beim Grundabstand.
 */
import { monitor } from '../../shared/contract/monitor'
import type { MonitorSnapshot } from '../../shared/system-monitor/snapshot'
import { poll } from '../../shared/util/follow'
import { publish } from '../page/publish'
import { WindowPart, type ScopeOf } from '../page/window-scope'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import type { Page } from '../ports/page'
import type { ProcessMetrics } from '../ports/process-metrics'

/** So oft misst der Monitor, solange eine Seite ihn zeigt (Q28). */
export const MONITOR_MS = 2_000

/** Das Abo eines Fensters; es endet mit dem Fenster. */
class MonitorOfWindow implements Disposable {
  close: (() => void) | undefined

  dispose(): void {
    this.close?.()
    this.close = undefined
  }
}

interface SystemMonitorParts {
  metrics: ProcessMetrics
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
}

/** Der Zusammenbau baut das einmal; so teilen zwei Zusammenbauten kein Abo (technik/177). */
export function createSystemMonitor({ metrics, scopeOf, log }: SystemMonitorParts) {
  const watchers = new WindowPart<MonitorOfWindow>()

  /** Ab jetzt misst er für dieses Fenster; der erste Stand kommt sofort. Ein zweites Abo ändert nichts. */
  function watch(page: Page): void {
    const scope = scopeOf(page)
    const watcher = watchers.of(scope, () => new MonitorOfWindow())
    // Eine Seite, die schon weg ist, bekommt kein Abo mehr.
    if (watcher.close || !scope.alive) return
    const poller = poll<MonitorSnapshot>({
      look: async () => ({ app: metrics.appProcesses() }),
      same: () => false,
      async apply(snapshot, live) {
        if (live()) publish(page, monitor.snapshot, snapshot)
        return true
      },
      ms: MONITOR_MS,
      failed: (error) => log.error('Systemmonitor messen', error)
    })
    watcher.close = () => poller.close()
  }

  /** Die Seite ist zu oder das Fenster verborgen: nicht mehr messen. */
  function unwatch(page: Page): void {
    watchers.find(scopeOf(page))?.dispose()
  }

  return { watch, unwatch }
}

export type SystemMonitor = ReturnType<typeof createSystemMonitor>
