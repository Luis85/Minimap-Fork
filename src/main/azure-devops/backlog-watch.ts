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
  log: Pick<Logger, 'error'>
  read(root: AbsolutePath): Promise<BacklogState>
  /** Ob im Ordner ein Abruf läuft. */
  busy(root: AbsolutePath): boolean
}

/** Der Wächter eines Fensters; nach `dispose` kann er neu beginnen. */
export class BacklogWatch implements Disposable {
  private readonly parts: BacklogWatchParts
  private follower: Follower | undefined
  private watch: FileWatch | undefined

  constructor(parts: BacklogWatchParts) {
    this.parts = parts
  }

  /** Ab jetzt bekommt `publish` jeden neuen Stand der Dateien; den ersten liest die Seite selbst. */
  start(root: AbsolutePath, publish: (state: BacklogState) => void): void {
    this.dispose()
    const { watcher, log, read, busy } = this.parts
    const failed = (error: unknown): void => log.error('Backlog aus Azure DevOps lesen', error)
    const follower = follow<BacklogState>({
      read: () => read(root),
      // Zahlen und Zeit bleiben gleich, wenn sich nur ein Titel ändert.
      same: () => false,
      publish,
      collectMs: COLLECT_MS,
      pausePerRead: 2,
      failed
    })
    this.follower = follower
    this.watch = watcher.watch(
      join(root, MINIMAP, FOLDER),
      RULE,
      (event) => {
        if (event.kind === 'error') failed(event.message)
        else if (event.kind !== 'ready' && !busy(root)) follower.touch()
      },
      { environment: root, owner: 'azure-devops' }
    )
  }

  dispose(): void {
    this.follower?.close()
    this.watch?.close()
    this.follower = undefined
    this.watch = undefined
  }
}
