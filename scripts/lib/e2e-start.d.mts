export type StartSteps<T> = {
  /** Ein Versuch: Prozess starten und auf das erste Fenster warten. */
  start: () => Promise<T>
  /** Beendet den Prozess des gescheiterten Versuchs samt Kindern und wartet auf sein Ende. */
  end: () => Promise<void>
  /** Die PIDs, die das Testprofil dieses Laufs noch halten. */
  holders: () => Promise<number[]>
  /** Beendet diese Prozesse hart. */
  kill: (pids: number[]) => Promise<void>
  pause: (ms: number) => Promise<unknown>
  /** Eine Zeile für das Ergebnis des Laufs. */
  report: (message: string) => void
}
export declare function isStartTimeout(error: unknown): error is Error
export declare function startWithRetry<T>(steps: StartSteps<T>): Promise<T>
