/** Beobachtet jeden Zugriff auf die Dateien der App: Name in der Messung, Meldung bei langsam oder zu groß (remote-control/381). */
import type { AppFile } from '../../ports/app-data'
import { storeNameOf } from '../../ports/app-data-stores'
import type { WatchedLogger } from '../../ports/logger'

/** Ab dieser Dauer hält ein Zugriff alles andere spürbar an. */
const SLOW_MS = 100
/** Ab dieser Größe wird eine Datei, die im Ganzen gelesen und geschrieben wird, bald zu langsam. */
const LARGE_BYTES = 4_000_000
/** So lange schweigt dieselbe Meldung zum selben Bestand. */
const QUIET_MS = 10 * 60_000

type Action = 'read' | 'write'

export function watchStores(log: WatchedLogger | undefined, now: () => number = () => performance.now()) {
  /** Wann eine Meldung zuletzt im Protokoll stand. */
  const told = new Map<string, number>()

  function warn(operation: string, file: AppFile, action: Action, details: Record<string, number>): void {
    const store = storeNameOf(file)
    const key = [operation, store, action].join(' ')
    const last = told.get(key)
    if (!log || (last !== undefined && now() - last < QUIET_MS)) return
    told.set(key, now())
    log.warn(operation, { store, action, ...details })
  }

  return {
    /** Führt den Zugriff aus. Gezählt wird alles bis zur Rückgabe, auch das Warten auf eine Sperre. */
    during<T>(file: AppFile, action: Action, run: () => T): T {
      const began = now()
      try {
        return log?.during ? log.during(`store.${storeNameOf(file)}.${action}`, run) : run()
      } finally {
        const ms = now() - began
        if (ms > SLOW_MS) warn('app-data.slow', file, action, { ms: Math.round(ms) })
      }
    },
    /** Meldet, wie groß die Datei beim Lesen oder Schreiben war. */
    size(file: AppFile, action: Action, bytes: number): void {
      if (bytes > LARGE_BYTES) warn('app-data.large', file, action, { bytes })
    }
  }
}
