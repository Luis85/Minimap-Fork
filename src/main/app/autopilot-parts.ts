/**
 * Baut die Wächter des Autopilots (always-on-agents/04) aus den Teilen des
 * Zusammenbaus. Eigene Datei, damit `compose.ts` nicht wächst. Der Wächter
 * beobachtet nichts selbst: Er hört auf die Meldungen von Board, Worktrees und
 * Sessions. Ein Fenster, dessen Board einen Stand bekommt, hält den Wächter
 * seines Ordners am Leben, bis es schließt oder neu lädt.
 */
import { createAutopilot, createAutopilotStore, createRunsStore, type UnattendedStart } from '../autopilot'
import type { Worktrees } from '../git'
import type { Sessions } from '../sessions'
import { autopilot as contract } from '../../shared/contract/autopilot'
import { pathPlatformFor } from '../../shared/path-containment'
import { publish } from '../page/publish'
import type { ScopeOf } from '../page/window-scope'
import type { AppData } from '../ports/app-data'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { HostPlatform } from '../ports/host-platform'
import type { Logger } from '../ports/logger'
import { workflowConfigOf, type Board } from '../workflow'

interface AutopilotParts {
  platform: Pick<HostPlatform, 'id'>
  appData: AppData
  files: EnvironmentFiles
  start: UnattendedStart
  board: Pick<Board, 'read' | 'watch'>
  worktrees: Pick<Worktrees, 'viewsOf' | 'hasViews' | 'onViewsChanged' | 'ticketWorktree'>
  sessions: Pick<Sessions, 'environmentSessions' | 'statusKnown' | 'onListed' | 'markAutomatic'>
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
}

/** Die Wächter und ihre Anmeldungen; der Abbau meldet ab und beendet jeden Wächter. */
export function autopilotOf({
  platform,
  appData,
  files,
  start,
  board,
  worktrees,
  sessions,
  scopeOf,
  log
}: AutopilotParts) {
  const pathPlatform = pathPlatformFor(platform.id)
  const autopilot = createAutopilot({
    start: start.start,
    store: createAutopilotStore(appData, log, pathPlatform),
    runs: createRunsStore(appData, log, pathPlatform),
    workflowConfigOf: (environmentPath) => workflowConfigOf({ appData, files }, environmentPath),
    boardOf: (environmentPath, root) => board.read(environmentPath, root),
    worktreesOf: (environmentPath) =>
      worktrees.hasViews(environmentPath) ? worktrees.viewsOf(environmentPath) : undefined,
    sessionsOf: async (environmentPath) =>
      sessions.statusKnown() ? sessions.environmentSessions(environmentPath) : undefined,
    ticketWorktree: (environmentPath, ticket) => worktrees.ticketWorktree(environmentPath, ticket),
    markAutomatic: (sessionId) => sessions.markAutomatic(sessionId),
    publish: (page, state) => publish(page, contract.changed, state),
    whenClosed: (page, closed) => void scopeOf(page).own({ dispose: closed }),
    now: Date.now,
    platform: pathPlatform,
    log
  })
  const listeners: Disposable[] = [
    board.watch.onSnapshot((environmentPath, page) => autopilot.attach(environmentPath, page)),
    worktrees.onViewsChanged((environmentPath) => autopilot.touch(environmentPath)),
    // Bei jedem Lesen der Liste; der Wächter liest nur bei geändertem Fingerabdruck (Q47).
    sessions.onListed((environmentPath) => void autopilot.sessionsListed(environmentPath))
  ]
  return {
    autopilot,
    dispose(): void {
      for (const listener of listeners) listener.dispose()
      autopilot.dispose()
    }
  }
}
