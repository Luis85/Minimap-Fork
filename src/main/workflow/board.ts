import type { BoardConfig } from '../ports/board-config'
/**
 * Das Board als ein Objekt: Gedächtnis des Lesens, Warteschlange der Nummern (`serially`) und die Wächter der
 * Fenster. Der Zusammenbau baut es einmal und reicht es den Routen; zwei Zusammenbauten teilen nichts (architecture/94).
 */
import type { AbsolutePath } from '../../shared/brands'
import { join } from 'node:path'
import type { Language } from '../../shared/i18n'
import type { WorkflowConfig, WorkflowSnapshot } from '../../shared/workflow/model'
import { boardWorktrees, type BoardWorktree, type ViewWithChanges } from '../../shared/workflow/worktree-tickets'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { FileWatcher } from '../ports/file-watcher'
import type { Logger } from '../ports/logger'
import type { ScopeOf } from '../page/connection-scope'
import { createWorkflowReader, type ReadWorkflow } from './read'
import { reviewClock } from './review-times'
import type { BoardSessions } from '../ports/board-sessions'
import type { ReviewProfile } from '../ports/review-profile'
import { withBoardSessions } from './board-sessions'
import { createBoardWatch } from './watch'
import type { createAssignments } from './assignment'
import { linkedOnly } from './linked-only'
import { readBoard } from './worktree-board'
import { createSerially, type Serially } from '../../shared/util/serially'

/**
 * Was das Board zwischen zwei Aufrufen hält: das Gedächtnis des Lesens und die Warteschlange der Nummern. Der
 * Zusammenbau baut es einmal (`createBoard`, architecture/94); die Schreiber bekommen es als `state` in `BoardWrite`.
 */
export interface BoardState {
  reviewHistory?: ReviewProfile['history'] | undefined
  assignments?: ReturnType<typeof createAssignments> | undefined
  readWorkflow: ReadWorkflow
  serially: Serially
  /** Schreibungen, die nur eine Session verknüpften oder lösten; `ticket-events.ts` meldet sie nicht (remote-control/238). */
  linked?: ReturnType<typeof linkedOnly> | undefined
  /** Was Agenten verknüpften und nur dieser Rechner weiß (remote-control/265); wer eine Session löst, löst sie auch hier. */
  sessions?: BoardSessions | undefined
  /**
   * Die aktiven Worktrees einer Umgebung (worktree-management/12): Ein Ticket, dessen Fassung aus einem
   * Worktree gilt, schreibt die App dorthin. Ohne gilt nur der Hauptordner.
   */
  worktreesOf?: ((environmentPath: string) => readonly BoardWorktree[]) | undefined
}

/**
 * Was ein Schreiber im Board über seine Umgebung weiß: den Zustand des Boards, den Datei-Port, den Ordner der
 * Umgebung, ihre Konfiguration und die Sprache. Jeder Schreiber (`write-*.ts`) bekommt es als erstes Argument;
 * die Route baut es je Aufruf (`boardWriteOf` in `ipc/routes/workflow.ts`, architecture/98).
 */
export interface BoardWrite {
  state: BoardState
  files: EnvironmentFiles
  environmentPath: AbsolutePath
  config: WorkflowConfig
  language: Language
}

/**
 * Die Warteschlange der Nummern (`createSerially`): Alle Fenster legen über diesen Prozess an, und zwei
 * gleichzeitig angelegte Tickets bekommen verschiedene Nummern.
 */
export { createSerially }

/** Der Schlüssel für `serially`: ein Eintrag einer Umgebung. */
export const queueKey = (environmentPath: AbsolutePath, entry: string): string =>
  join(environmentPath, ...entry.split('/'))

interface BoardParts {
  boardConfig?: BoardConfig
  reviewProfile?: ReviewProfile
  assignments?: BoardState['assignments']
  sessions?: BoardSessions | undefined
  files: EnvironmentFiles
  /** Der Wächter der App (Port `FileWatcher`). */
  watcher: FileWatcher
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
  /**
   * Die Worktrees einer Umgebung aus der letzten Meldung, mit den Pfaden aus `git status` darin und den committeten
   * Tickets eines Features (worktree-management/12). Erst beim Lesen gefragt; ohne liest das Board nur den Hauptordner.
   */
  worktreesOf?: ((environmentPath: string) => readonly ViewWithChanges[]) | undefined
}

export function createBoard({
  reviewProfile,
  boardConfig,
  assignments,
  sessions,
  files,
  watcher,
  scopeOf,
  log,
  worktreesOf
}: BoardParts) {
  const active = (environmentPath: string) => boardWorktrees(worktreesOf?.(environmentPath) ?? [])
  const state: BoardState = {
    reviewHistory: reviewProfile?.history,
    assignments,
    readWorkflow: createWorkflowReader(),
    serially: createSerially(),
    linked: linkedOnly(),
    sessions,
    worktreesOf: active
  }
  const inFiles = (environmentPath: AbsolutePath, root: string): Promise<WorkflowSnapshot> =>
    readBoard(state.readWorkflow, files, environmentPath, root, active(environmentPath), log)
  const watch = createBoardWatch({
    sessions,
    reviewSince: reviewProfile && boardConfig ? reviewClock(files, reviewProfile, boardConfig) : undefined,
    files,
    watcher,
    scopeOf,
    log,
    readWorkflow: state.readWorkflow,
    worktreesOf: active
  })
  sessions?.onSaved((environmentPath) => watch.sessionsChanged(environmentPath))
  return {
    state,
    watch,
    /** Wie `read`, ohne das, was nur dieser Rechner weiß (`BoardState.sessions`). */
    inFiles,
    /**
     * Der Stand des Boards einer Umgebung ohne Fenster dazu, wie die Fenster ihn bekommen: mit den
     * geltenden Fassungen aus den aktiven Worktrees und demselben Gedächtnis (always-on-agents/04).
     */
    read: async (environmentPath: AbsolutePath, root: string): Promise<WorkflowSnapshot> =>
      withBoardSessions(await inFiles(environmentPath, root), sessions?.of(environmentPath) ?? [])
  }
}

export type Board = ReturnType<typeof createBoard>
