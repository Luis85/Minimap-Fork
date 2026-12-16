/**
 * Die Kennung des laufenden Vorgangs (technik/245): Der Router vergibt je Anfrage
 * und Nachricht eine und führt den Handler in `run` aus; das Protokoll fragt
 * `current` und schreibt sie in jede Zeile, auch nach `await`. Kein Zustand auf
 * Modulebene: `app/compose.ts` legt den Kontext einmal an.
 */
import { AsyncLocalStorage } from 'node:async_hooks'

interface RequestContext {
  /** Führt `fn` mit der Kennung `id` aus; was darin entsteht, auch asynchron, trägt sie. */
  run<T>(id: string, fn: () => T): T
  /** Die Kennung des Vorgangs, in dem der Aufruf läuft; außerhalb `undefined`. */
  current(): string | undefined
}

export function createRequestContext(): RequestContext {
  const storage = new AsyncLocalStorage<string>()
  return {
    run: (id, fn) => storage.run(id, fn),
    current: () => storage.getStore()
  }
}
