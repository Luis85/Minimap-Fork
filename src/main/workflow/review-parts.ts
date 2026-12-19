import type { AbsolutePath } from '../../shared/brands'
import type { Session } from '../../shared/session'
import type { IndependentState } from '../../shared/workflow/independent-review'
import type { Worktrees } from '../git'
import type { AppData } from '../ports/app-data'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { GitCli } from '../ports/git-cli'
import type { WindowRegistry } from '../ports/window-registry'
import type { Board } from './board'
import type { ReviewThreadsMain } from './review-threads'

export type ReviewTrees = Pick<Worktrees, 'details' | 'viewsOf' | 'reviewDiff' | 'reviewText'>
export interface ReturnSources {
  git?: Pick<GitCli, 'changedFiles' | 'isMerged'>
  trees: ReviewTrees
  sessions: (root: AbsolutePath) => Promise<Session[]>
}

/** Was Rückgabe, schnelle Abnahme und Übernahme der Prüfung brauchen. Die Routen des Boards reichen ihre Teile durch. */
export interface ReviewParts {
  returnSources?: ReturnSources
  reviewBusy?: (root: AbsolutePath, path: string) => boolean | Promise<boolean>
  automaticReview?: { read(root: AbsolutePath, path: string): Promise<IndependentState> } | undefined
  /**
   * Die Gespräche der Prüfung (Fähigkeit `review-threads`, erweiterungen/27), bei jeder Frage neu gelesen: Geht der
   * Anbieter aus, gilt ohne Neustart der Weg ohne Gespräch.
   */
  reviewThreads?: (() => ReviewThreadsMain | undefined) | undefined
  files: EnvironmentFiles
  board: Pick<Board, 'state'>
  appData: AppData
  registry: Pick<WindowRegistry, 'environmentOf'>
}
