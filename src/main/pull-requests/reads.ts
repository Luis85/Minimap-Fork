/**
 * Abrufe bei der Plattform, die ein Fenster abbrechen kann (azure-devops/12): je Schlüssel höchstens einer. Ein neuer
 * bricht den vorigen ab, denn dessen Antwort zeigt niemand mehr.
 */
import type { Disposable } from '../ports/disposable'

interface Reads extends Disposable {
  /** `window`: Das Fenster, das abruft, ist zu Ende. */
  run<T>(key: string, window: AbortSignal, read: (signal: AbortSignal) => Promise<T>): Promise<T>
  cancel(key: string): void
}

export function createReads(): Reads {
  const running = new Map<string, AbortController>()
  return {
    async run(key, window, read) {
      running.get(key)?.abort()
      const own = new AbortController()
      running.set(key, own)
      try {
        return await read(AbortSignal.any([own.signal, window]))
      } finally {
        if (running.get(key) === own) running.delete(key)
      }
    },
    cancel: (key) => running.get(key)?.abort(),
    dispose() {
      for (const read of running.values()) read.abort()
    }
  }
}
