/**
 * Port „Leitung zur CLI“ (agenten-zugriff/32): die andere Seite von `core-launcher.ts`, im Prozess des Kerns ohne
 * Fenster. Umgesetzt in `src/main/adapters/core-channel.ts`.
 */
export interface CoreChannel {
  /** Jede ganze Zeile bis `CORE_LINE_MAX`; eine längere übergeht der Adapter. Genau ein Zuhörer. */
  onLine(listener: (line: string) => void): void
  /** Die Eingabe ist zu Ende: Die CLI ist fort. */
  onEnd(listener: () => void): void
  /**
   * Ein Signal an den Kern selbst: `stop` (SIGINT, SIGTERM) bittet um sein Ende wie Strg+C an der CLI, `hangup`
   * (SIGHUP) zählt wie deren Ende. Erst anmelden, wenn die Hülle bereit ist: Bis dahin setzt Electron eigene Handler
   * und verdrängte einen früheren still.
   */
  onSignal(listener: (signal: 'stop' | 'hangup') => void): void
  say(line: string): void
}
