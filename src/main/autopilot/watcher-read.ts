import type { AbsolutePath } from '../../shared/brands'
import { DEFAULT_REVIEW_LIMIT } from '../../shared/autopilot/config'
import { sessionPrint } from '../../shared/autopilot/session-print'
import type { AutopilotDependencies } from './watcher-dependencies'
import type { Look } from './start-selection'
import type { syncReader, syncSchedule } from './sync'
import { pendingReviews } from './owned-worktrees'

interface FolderSync {
  reader: ReturnType<typeof syncReader>
  sync: ReturnType<typeof syncSchedule>
}

/** Auch die letzte Startprüfung und ein manueller Versuch sehen dieselben Ansprüche und Git-Probleme. */
export function watcherRead(
  deps: AutopilotDependencies,
  remember: (root: string, print: string | undefined) => void,
  folder: (root: string) => FolderSync | undefined
) {
  return async function look(environmentPath: AbsolutePath): Promise<Look | undefined> {
    const seenSince = deps.now()
    const sessions = await deps.sessionsOf(environmentPath)
    remember(environmentPath, sessionPrint(sessions))
    if (!sessions) return undefined
    const workflow = await deps.workflowConfigOf(environmentPath)
    // Unmittelbar vor dem Board: Es liest die Worktrees, die es in diesem Augenblick kennt.
    const worktrees = deps.worktreesOf(environmentPath)
    if (!worktrees) return undefined
    const snapshot = await deps.boardOf(environmentPath, workflow.root)
    if (snapshot.problem) return undefined
    const ranked = deps.increments && deps.store.config(environmentPath).on
    const increments = ranked ? await deps.increments?.(environmentPath, snapshot.tickets) : undefined
    if (ranked && !increments) return
    return {
      increments,
      owned: await pendingReviews(
        worktrees,
        deps.store.config(environmentPath).reviewLimit ?? DEFAULT_REVIEW_LIMIT,
        deps.merged?.bind(undefined, environmentPath)
      ),
      issues: folder(environmentPath)?.reader.issues(),
      claims: folder(environmentPath)?.sync.claims(),
      seenSince,
      workflow,
      snapshot,
      worktrees,
      sessions
    }
  }
}
