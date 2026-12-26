import type { AbsolutePath } from '../../shared/brands'
import type { AutopilotConfig } from '../../shared/autopilot/config'
import type { AutopilotView } from '../../shared/autopilot/runs'
import type { Connection } from '../ports/connection'
import { streamConnectionId } from '../ports/connection'
import type { Scope } from '../lifecycle'
import type { Sessions } from '../sessions'
import type { Autopilot } from '../autopilot'
import { followBoard, workflowConfigOf } from '../workflow'
import type { BoardConfig } from '../ports/board-config'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Git } from '../ports/git'
import type { Logger } from '../ports/logger'

export interface HeadlessRun {
  root: AbsolutePath
  config: AutopilotConfig
  synced?(event: 'fetched' | 'advanced' | 'offline'): void
  changed(view: AutopilotView): void
  ready(): void
  failed(reason: 'locked' | 'unavailable'): void
}

/**
 * Der Halter der Ticketstarts ohne Fenster: Die Reservierung einer neuen Session (`beginStart`) gehört immer einer
 * Verbindung, sonst den Fenstern. Board, Worktrees und Wächter hängen nicht daran, sondern an der Umgebung.
 */
export function localOwner(alive: () => boolean): Connection {
  return { id: streamConnectionId('local', 1), kind: 'local', send() {}, isClosed: () => !alive() }
}

interface HeadlessContext {
  shell: { whenReady(): Promise<unknown> }
  language: { useChosenLanguage(): void }
  claudeStatus: { start(): void }
  boardConfig: BoardConfig
  files: EnvironmentFiles
  log: Pick<Logger, 'error'>
  /** Der Abbau: Was hier folgt, endet mit ihm; danach beginnt nichts mehr. */
  lifecycle: Pick<Scope, 'own' | 'alive'>
}

interface HeadlessSources {
  board: Parameters<typeof followBoard>[0]['board']
  sessions: Pick<Sessions, 'watchStatus'>
  worktrees: Pick<Git['worktrees'], 'follow'>
  autopilot: Pick<Autopilot, 'follow'>
}

/** Folgt der Umgebung wie ein Fenster, nur ohne eines: Sessions, Worktrees, Board, zuletzt der Wächter. */
export function startHeadless(
  run: HeadlessRun,
  context: HeadlessContext,
  { board, sessions, worktrees, autopilot }: HeadlessSources
) {
  const { shell, language, claudeStatus, boardConfig, files, log, lifecycle } = context
  void shell
    .whenReady()
    .then(async () => {
      if (!lifecycle.alive) return
      language.useChosenLanguage()
      claudeStatus.start()
      // Ohne lesbare Konfiguration gibt es kein Board und darum keinen Lauf.
      await workflowConfigOf({ boardConfig, files }, run.root)
      if (!lifecycle.alive) return
      const { own } = lifecycle
      sessions.watchStatus()
      own(worktrees.follow(run.root))
      own(followBoard({ board, boardConfig, files, log }, run.root))
      own(autopilot.follow(run.root, run.changed))
      run.ready()
    })
    .catch((error: unknown) => {
      log.error('Autopilot', error)
      run.failed('unavailable')
    })
}
