/**
 * Port „Start des Kerns“ (agenten-zugriff/32): Die CLI `minimap` startet für `minimap serve` das Programm der App als
 * Kindprozess und spricht mit ihm Zeile für Zeile (`src/shared/agent-api/core-events.ts`). Umgesetzt in
 * `src/main/adapters/core-launcher.ts`.
 */
import type { Refused } from '../../shared/file-problem'

/** Wie der Kern endete: der Exitcode (`null` nach einem Signal) und das Ende seiner Ausgabe auf stderr. */
export interface CoreEnd {
  code: number | null
  errors: string
}

export interface CoreProcess {
  /** Schickt eine Zeile; nach dem Ende des Kerns ohne Wirkung. */
  send(line: string): void
  /** Beendet ihn sofort, ohne geordneten Abbau. */
  kill(): void
  /** Erfüllt, sobald er endet und seine Ausgabe gelesen ist; auch wenn er gar nicht erst startete. */
  readonly ended: Promise<CoreEnd>
}

export interface CoreLauncher {
  /**
   * Startet das Programm der App; `onLine` bekommt jede Zeile seiner Ausgabe. `args`: was hinter `serve` steht
   * (`--folder=…`, agenten-zugriff/47).
   */
  launch(onLine: (line: string) => void, args?: readonly string[]): Promise<CoreProcess | Refused<'app-not-found'>>
}
