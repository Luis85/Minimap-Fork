import type { AbsolutePath } from '../../shared/brands'
import type { AutopilotConfig } from '../../shared/autopilot/config'
import type { AutopilotView } from '../../shared/autopilot/runs'
import type { Connection } from '../ports/connection'
import { streamConnectionId } from '../ports/connection'
import type { ScopeOf } from '../page/connection-scope'
import type { HeadlessGit } from '../ipc/plugins/git-assembly'
import type { Sessions } from '../sessions'
import type { Autopilot } from '../autopilot'
import { followBoard, workflowConfigOf } from '../workflow'
import type { BoardConfig } from '../ports/board-config'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'

export interface HeadlessRun {
  root: AbsolutePath
  config: AutopilotConfig
  synced?(event: 'fetched' | 'advanced' | 'offline'): void
  changed(view: AutopilotView): void
  ready(): void
  failed(reason: 'locked' | 'unavailable'): void
}

export function localOwner(alive: () => boolean): Connection {
  return { id: streamConnectionId('local', 1), kind: 'local', send() {}, isClosed: () => !alive() }
}

/** Dieselben Quellen wie ein Fenster. Die lokale Verbindung besitzt deren Abos und Reservierungen. */
function observeHeadless(
  run: HeadlessRun,
  owner: Connection,
  scopeOf: ScopeOf,
  sources: {
    sessions: Pick<Sessions, 'watchStatus'>
    worktrees: HeadlessGit
    autopilot: Pick<Autopilot, 'attach'>
  },
  board: () => Disposable
) {
  const { sessions, worktrees, autopilot } = sources
  sessions.watchStatus()
  worktrees.show(run.root, owner, scopeOf)
  scopeOf(owner).own(board())
  autopilot.attach(run.root, owner)
  run.ready()
}

interface HeadlessContext {
  shell: { whenReady(): Promise<unknown> }
  language: { useChosenLanguage(): void }
  claudeStatus: { start(): void }
  boardConfig: BoardConfig
  files: EnvironmentFiles
  log: Pick<Logger, 'error'>
  scopeOf: ScopeOf
}
export function startHeadless(
  run: HeadlessRun,
  owner: Connection,
  context: HeadlessContext,
  {
    board,
    ...sources
  }: Parameters<typeof observeHeadless>[3] & {
    board: Parameters<typeof followBoard>[0]['board']
  }
) {
  const { shell, language, claudeStatus, boardConfig, files, log, scopeOf } = context
  void shell
    .whenReady()
    .then(async () => {
      if (owner.isClosed()) return
      language.useChosenLanguage()
      claudeStatus.start()
      // Ohne lesbare Konfiguration gibt es kein Board und darum keinen Lauf.
      await workflowConfigOf({ boardConfig, files }, run.root)
      if (owner.isClosed()) return
      const follow = () => followBoard({ board, boardConfig, files, log }, run.root, owner)
      observeHeadless(run, owner, scopeOf, sources, follow)
    })
    .catch((error: unknown) => {
      log.error('Autopilot', error)
      run.failed('unavailable')
    })
}
