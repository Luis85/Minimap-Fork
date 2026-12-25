/**
 * Port „Leitung zur CLI“ (agenten-zugriff/32): die andere Seite von `core-launcher.ts`, im Prozess des Kerns ohne
 * Fenster. Umgesetzt in `src/main/adapters/core-channel.ts`.
 */
export interface CoreChannel {
  onLine(listener: (line: string) => void): void
  /** Die Eingabe ist zu Ende: Die CLI ist fort. */
  onEnd(listener: () => void): void
  /** SIGINT oder SIGTERM an den Kern selbst. */
  onSignal(listener: () => void): void
  say(line: string): void
}
