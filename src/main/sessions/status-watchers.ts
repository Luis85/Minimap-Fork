/** Wer den Status der Sessions braucht: offene Fenster und wer ohne Fenster zuhört, etwa eine Freigabe von Remote Control. */
import type { Disposable } from '../ports/disposable'

export function statusWatchers(
  /** `openEnvironments` zählt auch die ohne Fenster (agenten-zugriff/47). */
  open: { hasWindows(): boolean; openEnvironments(): readonly unknown[] },
  begun: () => void
) {
  const watchers = new Set<object>()
  return {
    hasSubscribers: () => watchers.size > 0 || open.hasWindows() || open.openEnvironments().length > 0,
    /** Fragt den Status auch ohne Fenster ab, bis der Aufrufer `dispose` ruft. */
    keepWatching(): Disposable {
      const watcher = {}
      watchers.add(watcher)
      begun()
      return { dispose: () => void watchers.delete(watcher) }
    }
  }
}
