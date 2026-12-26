/**
 * Wer dem Wächter eines Ordners folgt: die Fenster, die ihn zeigen, und `minimap autopilot` ohne eines
 * (agenten-zugriff/42). Der Wächter lebt, solange jemand folgt, und jeder bekommt jeden neuen Stand.
 */
import type { AbsolutePath, ConnectionId } from '../../shared/brands'
import type { AutopilotView } from '../../shared/autopilot/runs'
import type { Connection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { AutopilotDependencies } from './watcher-dependencies'

type Tell = (state: AutopilotView) => void
export type Audience = Map<ConnectionId | symbol, Tell>

interface Followed {
  readonly environmentPath: AbsolutePath
  readonly audience: Audience
  readonly dialogs: Set<ConnectionId>
  readonly state: AutopilotView | undefined
}

interface Parts<Folder extends Followed> {
  /** Der Wächter des Ordners; fehlt er, beginnt er. */
  watched(environmentPath: AbsolutePath): Folder
  close(folder: Folder): void
  touch(environmentPath: AbsolutePath): void
  deps: Pick<AutopilotDependencies, 'publish' | 'whenClosed'>
}

export function folderAudience<Folder extends Followed>({ watched, close, touch, deps }: Parts<Folder>) {
  /** Nimmt jemanden auf, einmal; das Ergebnis lässt ihn los, und mit dem Letzten endet der Wächter. */
  function join(root: AbsolutePath, key: ConnectionId | symbol, tell: Tell): (() => void) | undefined {
    const own = watched(root)
    if (own.audience.has(key)) return undefined
    own.audience.set(key, tell)
    if (own.state) tell(own.state)
    return () => {
      if (!own.audience.delete(key)) return
      if (typeof key === 'string') own.dialogs.delete(key)
      if (own.audience.size === 0) close(own)
    }
  }

  return {
    /** Ein Fenster zeigt den Ordner (sein Board meldet einen Stand), bis es schließt. */
    attach(environmentPath: AbsolutePath, page: Connection): void {
      const leave = join(environmentPath, page.id, (state) => {
        if (!page.isClosed()) deps.publish(page, state)
      })
      if (leave) deps.whenClosed(page, leave)
      touch(environmentPath)
    },
    /** Folgt dem Ordner ohne Fenster, bis `dispose`. */
    follow(environmentPath: AbsolutePath, changed: Tell): Disposable {
      const leave = join(environmentPath, Symbol('ohne Fenster'), changed)
      touch(environmentPath)
      return { dispose: () => leave?.() }
    }
  }
}
