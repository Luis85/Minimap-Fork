/**
 * Das Board einer Umgebung für die Prüfläufe im Hintergrund, solange kein Fenster sie zeigt (workflow-board/77). Zeigt
 * eines sie, liefert sein Wächter die Stände (`board.watch.onSnapshot`), und diese Quelle schweigt: Zwei Leser
 * nebeneinander könnten einen älteren Stand nach dem neueren melden, und ein Ticket träte zweimal in die Prüfspalte ein.
 *
 * Sobald das Board seine Umgebung selbst beobachtet (workflow-board/71), tritt dessen Strom an diese Stelle.
 */
import { join } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import { follow } from '../../../shared/util/follow'
import { REPO_CONFIG_PATH, type WorkflowSnapshot } from '../../../shared/workflow/model'
import type { BoardConfig } from '../../ports/board-config'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { FileWatch, FileWatcher, WatchEvent } from '../../ports/file-watcher'
import type { Logger } from '../../ports/logger'
import type { Board } from '../board'
import { workflowConfigOf } from '../follow'
import { resolveRoot } from '../read'

/** Dieselben Zeiten wie der Wächter eines Fensters (`watch.ts`). */
const COLLECT_MS = 120
const HOLD_MS = 1_000

interface BoardSourceParts {
  board: Pick<Board, 'read'>
  boardConfig: BoardConfig
  files: EnvironmentFiles
  watcher: FileWatcher
  log: Pick<Logger, 'error'>
}

/** `windowed`: Zeigt gerade ein Fenster die Umgebung? `seen` bekommt jeden lesbaren Stand, den ersten gleich. */
export function boardWithoutWindow(
  parts: BoardSourceParts,
  environment: AbsolutePath,
  windowed: () => boolean,
  seen: (snapshot: WorkflowSnapshot) => void
): Disposable {
  const { board, files, watcher, log } = parts
  let closed = false
  let watched: { target: string; watch: FileWatch } | undefined

  const following = follow<WorkflowSnapshot | undefined>({
    read,
    // Verglichen wird beim Empfänger: Er kennt auch die Stände der Fenster.
    same: () => false,
    publish(snapshot) {
      if (snapshot && !windowed()) seen(snapshot)
    },
    collectMs: COLLECT_MS,
    holdMs: HOLD_MS,
    failed: (error) => log.error(`Board ohne Fenster lesen in ${environment}`, error)
  })
  const changed = (event: WatchEvent): void => {
    if (event.kind === 'error') log.error(`Board ohne Fenster beobachten in ${environment}`, event.message)
    else following.touch()
  }

  async function read(): Promise<WorkflowSnapshot | undefined> {
    const { root } = await workflowConfigOf(parts, environment)
    await watchRoot(root)
    return windowed() ? undefined : board.read(environment, root)
  }

  /** Beobachtet den Basisordner aus der Konfiguration, auch bevor es ihn gibt; nie einen außerhalb der Umgebung. */
  async function watchRoot(root: string): Promise<void> {
    const resolved = await resolveRoot(files, environment, root)
    if (closed) return
    const inside = 'path' in resolved || (resolved.problem !== 'invalid' && resolved.problem !== 'outside')
    const target = 'path' in resolved ? resolved.path : inside ? join(environment, root) : undefined
    if (watched?.target === target) return
    watched?.watch.close()
    watched = target ? { target, watch: watcher.watch(target, { depth: 2 }, changed, source('board')) } : undefined
  }

  const source = (what: string) => ({ environment, owner: `workflow-runs.${what}` })
  const config = watcher.watch(
    join(environment, ...REPO_CONFIG_PATH.split('/')),
    { depth: 0 },
    changed,
    source('config')
  )
  void following.refresh()
  return {
    dispose() {
      closed = true
      following.close()
      config.close()
      watched?.watch.close()
    }
  }
}
