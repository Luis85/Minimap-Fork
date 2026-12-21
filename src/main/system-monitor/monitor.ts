/**
 * Der Systemmonitor im Hauptprozess (systemmonitor/01, Spec Q28): misst je
 * Fenster alle 2 s, solange dessen Seite „Systemmonitor“ sichtbar ist, und
 * schickt den Stand als `monitor.snapshot`. Ohne Abo misst er nichts: Die
 * Seite meldet sich ab, wenn sie schließt oder verdeckt ist; mit dem Fenster
 * endet das Abo von selbst. Ist das Fenster verborgen oder minimiert
 * (`pageShown`), misst er auch mit Abo nicht: Die Seite merkt das ohne Bremse
 * im Hintergrund nicht selbst (app-rahmen/79). Nichts landet auf der Platte; den
 * Verlauf von 60 s hält die Seite.
 *
 * Die Schleife ist `poll` (architecture/91). Jede Messung ist ein neuer Stand
 * (`same` immer falsch), so bleibt es beim Grundabstand.
 *
 * Die Terminals (systemmonitor/02) kommen aus `terminals.processTrees`: je
 * Takt eine Abfrage von `tree()` je Terminal, gruppiert nach der Umgebung
 * ihres Fensters. „Zeigen“ holt das Fenster eines Terminals nach vorn, auch
 * aus dem Tray, und sagt ihm, welches Feld es öffnen soll. Nichts hier beendet
 * einen Prozess (Spec Q25).
 *
 * Die Zeile „Claude Code“ (systemmonitor/03) schätzt `claude-code.ts` aus der
 * Prozessliste des Systems (Port `SystemProcesses`), ohne die Prozesse von
 * Electron und der Terminals. Unter Unix ist das dasselbe `ps` wie für `tree()`.
 */
import type { MonitorSnapshot } from '../../shared/system-monitor/snapshot'
import type { TerminalId } from '../../shared/brands'
import { monitor } from '../../shared/contract/monitor'
import { shell } from '../../shared/contract/shell'
import { terminal } from '../../shared/contract/terminal'
import { poll } from '../../shared/util/follow'
import { outsideRequests } from '../diagnostics'
import { publish } from '../page/publish'
import { WindowPart, type ScopeOf } from '../page/connection-scope'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import type { WindowConnection } from '../ports/connection'
import type { WindowRegistry } from '../ports/window-registry'
import type { Terminals } from '../terminal'
import { measure, type MeasurementParts } from './measure'

/** So oft misst der Monitor, solange eine Seite ihn zeigt (Q28). */
const MONITOR_MS = 2_000

/** Der Takt eines verborgenen oder minimierten Fensters: nichts gemessen, nichts geschickt. */
const NOT_SHOWN = 'not-shown'

/** Das Abo eines Fensters; es endet mit dem Fenster. */
class MonitorOfWindow implements Disposable {
  close: (() => void) | undefined

  dispose(): void {
    this.close?.()
    this.close = undefined
  }
}

interface SystemMonitorParts extends MeasurementParts {
  terminals: Pick<Terminals, 'processTrees' | 'terminalToShow'>
  registry: Pick<WindowRegistry, 'environmentOf' | 'focusPage' | 'pageShown'>
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
}

/** Der Zusammenbau baut das einmal; so teilen zwei Zusammenbauten kein Abo (architecture/99). */
export function createSystemMonitor(parts: SystemMonitorParts) {
  const { terminals, registry, scopeOf, log } = parts
  const watchers = new WindowPart<MonitorOfWindow>()
  let nextInstance = 1

  /** Ab jetzt misst er für dieses Fenster; der erste Stand kommt sofort. Ein zweites Abo ändert nichts. */
  function watch(page: WindowConnection): void {
    const scope = scopeOf(page)
    const watcher = watchers.of(scope, () => new MonitorOfWindow())
    // Eine Seite, die schon weg ist, bekommt kein Abo mehr, ebenso keine nach dem Abschalten.
    if (watcher.close || !scope.alive || !watchers.alive) return
    const controller = new AbortController()
    const instance = nextInstance++
    const poller = poll<MonitorSnapshot | typeof NOT_SHOWN>({
      // Die Seite meldet das Verbergen nicht ab (app-rahmen/79): Der Hauptprozess fragt je Takt selbst. So bleibt
      // es beim Grundabstand, und wieder zu sehen kommt der nächste Stand binnen 2 s.
      look: async () => (registry.pageShown(page.pageId) ? measure(parts, controller.signal) : NOT_SHOWN),
      same: () => false,
      async apply(snapshot, live) {
        if (live() && snapshot !== NOT_SHOWN && registry.pageShown(page.pageId)) {
          if (snapshot.observations)
            snapshot.observations = snapshot.observations.map((step) => ({ ...step, instance }))
          publish(page, monitor.snapshot, snapshot)
        }
        return true
      },
      ms: MONITOR_MS,
      failed: (error) => log.error('Systemmonitor messen', error)
    })
    watcher.close = () => {
      poller.close()
      controller.abort()
    }
  }

  /** Die Seite ist zu oder das Fenster verborgen: nicht mehr messen. */
  function unwatch(page: WindowConnection): void {
    watchers.find(scopeOf(page))?.dispose()
  }

  /**
   * „Zeigen“: das Fenster des Terminals nach vorn, auch verborgen im Tray
   * (`focusPage` zeigt es), und dort sein Feld. Ein Start-Terminal hat kein
   * Feld; es steht im Fenster, solange der Start läuft. `false`: nicht mehr offen.
   */
  function show(terminalId: TerminalId): boolean {
    const found = terminals.terminalToShow(terminalId)
    if (!found || found.owner.isClosed()) return false
    const { owner, target } = found
    registry.focusPage(owner.pageId)
    if (target.kind === 'session') publish(owner, terminal.show, target.sessionId)
    else if (target.kind === 'shell') publish(owner, shell.show, target.shellId)
    return true
  }

  // Das Messen gehört zu keiner Anfrage, auch wenn das Abo in einer beginnt (architecture/120).
  // `dispose`: Abgeschaltet endet das Messen in allen Fenstern (erweiterungen/07, Q11).
  return { ...outsideRequests({ watch, unwatch, show }, ['watch']), dispose: () => watchers.dispose() }
}

export type SystemMonitor = ReturnType<typeof createSystemMonitor>
