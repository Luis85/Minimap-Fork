/**
 * Die Quellen der Ereignisse, die je offener Umgebung laufen (erweiterungen/20), im Zusammenbau: der Wächter der
 * Umgebung für `files.changed` und der Vergleich der Stände des Boards für `ticket.*`. `opened` gehört zur offenen
 * Umgebung, einmal, gleich ob und wie viele Fenster sie zeigen (`whileOpen` am Auflöser, workflow-board/77). Hier statt in `compose.ts`, damit der Zusammenbau nur wenige Zeilen braucht.
 */
import type { AbsolutePath } from '../../shared/brands'
import { createEnvironmentWatch } from '../environment'
import { disposeAll } from '../lifecycle'
import type { BoardConfig } from '../ports/board-config'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { EventSink } from '../ports/event-sink'
import type { FileWatcher } from '../ports/file-watcher'
import type { Logger } from '../ports/logger'
import { createTicketEventSource, workflowConfigOf, type Board } from '../workflow'

interface EventSourceParts {
  watcher: FileWatcher
  files: EnvironmentFiles
  boardConfig: BoardConfig
  events: Pick<EventSink, 'publish'>
  board: Pick<Board, 'watch'> & { state: Pick<Board['state'], 'linked'> }
  log: Pick<Logger, 'error'>
}

export function environmentEventSources(parts: EventSourceParts) {
  const { watcher, files, boardConfig, events, board, log } = parts
  const environments = createEnvironmentWatch({ watcher, events, log })
  const tickets = createTicketEventSource({
    events,
    configOf: (environment) => workflowConfigOf({ boardConfig, files }, environment),
    log,
    linked: board.state.linked
  })
  const snapshots = board.watch.onSnapshot((environment, snapshot) => void tickets.observe(environment, snapshot))
  return {
    /** Die Umgebung `root` ist offen. */
    opened(root: AbsolutePath): Disposable {
      const watch = environments.open(root)
      return disposeAll([watch, { dispose: () => tickets.forget(root) }], log)
    },
    dispose(): void {
      snapshots.dispose()
      environments.dispose()
    }
  }
}
