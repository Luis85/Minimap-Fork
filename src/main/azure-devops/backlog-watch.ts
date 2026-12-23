/**
 * Folgt den Dateien von Azure DevOps, solange ein Fenster die Seite zeigt (azure-devops/05): Verbindung und Backlog
 * ändern sich auch durch Git, einen Editor oder einen Agenten. Er hängt über den Port am einen Wächter der Umgebung
 * und endet mit der Seite oder dem Fenster. Während eines Abrufs schweigt er; dessen Ende meldet den Stand selbst.
 */
import { join } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import type { BacklogState } from '../../shared/azure-devops/backlog'
import { CONNECTION_PATH } from '../../shared/azure-devops/connection'
import { follow, type Follower } from '../../shared/util/follow'
import { WindowPart, type ScopeOf } from '../page/connection-scope'
import type { Connection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { FileWatch, FileWatcher, WatchRule } from '../ports/file-watcher'
import type { Logger } from '../ports/logger'

/** So lange sammelt er Meldungen: Ein Pull ändert viele Dateien. */
const COLLECT_MS = 250
const [MINIMAP = '', FOLDER = '', CONNECTION = ''] = CONNECTION_PATH.split('/')
const RULE: WatchRule = {
  depth: 1,
  keep: [
    { depth: 0, name: CONNECTION },
    { depth: 0, name: 'backlog' }
  ]
}

interface BacklogWatchParts {
  watcher: FileWatcher
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
  read(root: AbsolutePath): Promise<BacklogState>
  /** Ob im Ordner ein Abruf läuft. */
  busy(root: AbsolutePath): boolean
  publish(window: Connection, state: BacklogState): void
}

class FilesOfWindow implements Disposable {
  private follower: Follower | undefined
  private watch: FileWatch | undefined

  start(follower: Follower, watch: FileWatch): void {
    this.dispose()
    this.follower = follower
    this.watch = watch
  }

  dispose(): void {
    this.follower?.close()
    this.watch?.close()
    this.follower = undefined
    this.watch = undefined
  }
}

export function createBacklogWatch({ watcher, scopeOf, log, read, busy, publish }: BacklogWatchParts) {
  const windows = new WindowPart<FilesOfWindow>()
  const partOf = (window: Connection) => windows.of(scopeOf(window), () => new FilesOfWindow())
  const failed = (error: unknown): void => log.error('Backlog aus Azure DevOps lesen', error)
  return {
    /** Ab jetzt meldet das Fenster jeden neuen Stand der Dateien; den ersten liest die Seite selbst. */
    show(root: AbsolutePath, window: Connection): void {
      const follower = follow<BacklogState>({
        read: () => read(root),
        // Zahlen und Zeit bleiben gleich, wenn sich nur ein Titel ändert.
        same: () => false,
        publish: (state) => publish(window, state),
        collectMs: COLLECT_MS,
        pausePerRead: 2,
        failed
      })
      const watch = watcher.watch(
        join(root, MINIMAP, FOLDER),
        RULE,
        (event) => {
          if (event.kind === 'error') failed(event.message)
          else if (event.kind !== 'ready' && !busy(root)) follower.touch()
        },
        { environment: root, owner: 'azure-devops' }
      )
      partOf(window).start(follower, watch)
    },
    hide: (window: Connection): void => partOf(window).dispose(),
    dispose: (): void => windows.dispose()
  }
}
