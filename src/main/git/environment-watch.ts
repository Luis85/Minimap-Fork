/**
 * Ein Wächter je Umgebung für alle, die ihm folgen (git/12): die Ströme von Fenstern, CLI und Agenten und was die offene
 * Umgebung selbst braucht. Der Erste beginnt ihn, der Letzte beendet ihn; wer später dazukommt, bekommt den letzten Stand
 * sofort. Was er sieht, sagt der Aufrufer (`begin`): der Branch (`branch-watch.ts`) und der Checkout (`checkout-watch.ts`).
 */
import type { AbsolutePath } from '../../shared/brands'
import { createStateSource, type StateSource } from '../page/state-source'
import type { Disposable } from '../ports/disposable'

/** Der laufende Wächter einer Umgebung. */
export interface EnvironmentWatcher {
  /** Gleich nachsehen, nicht erst im nächsten Abstand. */
  now(): void
  close(): void
}

/** Meldet sich an, hört jeden Stand und meldet sich ab. */
export type FollowEnvironment<T> = (environment: AbsolutePath, seen?: (value: T) => void) => Disposable

interface Watched<T> {
  readonly source: StateSource<[value: T]>
  /** So viele folgen gerade. */
  followers: number
  last?: { value: T }
  watcher?: EnvironmentWatcher
}

export function createEnvironmentWatch<T>(
  begin: (environment: AbsolutePath, seen: (value: T) => void) => EnvironmentWatcher
) {
  const watched = new Map<AbsolutePath, Watched<T>>()

  function entryOf(environment: AbsolutePath): Watched<T> {
    const entry: Watched<T> = watched.get(environment) ?? { source: createStateSource(), followers: 0 }
    watched.set(environment, entry)
    return entry
  }

  function end(environment: AbsolutePath, entry: Watched<T>): void {
    if (watched.get(environment) !== entry) return
    watched.delete(environment)
    entry.watcher?.close()
  }

  const follow: FollowEnvironment<T> = (environment, seen = () => undefined) => {
    const entry = entryOf(environment)
    entry.followers += 1
    // Eine eigene Funktion je Anmeldung: Dieselbe zweimal angemeldet zählt zweimal.
    let listening: Disposable | undefined = entry.source.on((value) => seen(value))
    if (entry.watcher) {
      if (entry.last) seen(entry.last.value)
      entry.watcher.now()
    } else {
      entry.watcher = begin(environment, (value) => {
        entry.last = { value }
        entry.source.emit(value)
      })
    }
    return {
      dispose() {
        if (!listening) return
        listening.dispose()
        listening = undefined
        entry.followers -= 1
        if (entry.followers === 0) end(environment, entry)
      }
    }
  }

  return {
    follow,
    /** Der Wächter der Umgebung sieht gleich nach, wenn es einen gibt. */
    now: (environment: AbsolutePath): void => watched.get(environment)?.watcher?.now(),
    /** Alle laufenden Wächter sehen gleich nach. */
    allNow(): void {
      for (const { watcher } of watched.values()) watcher?.now()
    },
    /** Beendet alle Wächter. */
    dispose(): void {
      for (const [environment, entry] of [...watched]) end(environment, entry)
    }
  }
}
