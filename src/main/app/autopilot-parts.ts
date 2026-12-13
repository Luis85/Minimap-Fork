import type { NativeFolders } from '../ports/native-folders'
import type { AbsolutePath } from '../../shared/brands'
/**
 * Baut die Wächter des Autopilots (always-on-agents/04) aus den Teilen des
 * Zusammenbaus. Eigene Datei, damit `compose.ts` nicht wächst. Der Wächter
 * beobachtet nichts selbst: Er hört auf die Meldungen von Board, Worktrees und
 * Sessions. Ein Fenster, dessen Board einen Stand bekommt, hält den Wächter
 * seines Ordners am Leben, bis es schließt oder neu lädt. `autopilotWiring` baut
 * davor den Start ohne Klick (always-on-agents/03, `unattended-start-parts.ts`).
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
import { unattendedStartOf, type UnattendedStartParts } from './unattended-start-parts'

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
function autopilotOf({ platform, appData, files, start, board, worktrees, sessions, scopeOf, log }: AutopilotParts) {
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

/** Was Start ohne Klick und Wächter gemeinsam brauchen; die Teile, die beide anders lesen, stehen in `AutopilotOwners`. */
type SharedParts = { nativeFolders: NativeFolders } & Omit<
  UnattendedStartParts,
  'sessionIdOf' | 'markAutomatic' | 'board' | 'worktrees'
> &
  Omit<AutopilotParts, 'start' | 'board' | 'worktrees' | 'sessions'>

/** Nur die aktuelle, erneut geprüfte Arbeitskopie darf einen weiteren Schreiber bekommen. */
export async function reserveAutomaticFolder(folders: NativeFolders, root: AbsolutePath, cwd: AbsolutePath) {
  const list = await folders.list(root)
  if ('reason' in list) return
  const folder = list.value.find((item) => item.path === cwd)
  if (!folder || folder.busy) return
  const lease = await folders.claim(root, folder.key, true)
  if ('reason' in lease) return
  if (lease.value.path === cwd) return lease.value
  lease.value.dispose()
}

/** Board, Sessions und Worktrees, aus denen Start und Wächter je ihren Teil nehmen. */
interface AutopilotOwners {
  board: AutopilotParts['board'] & { state: UnattendedStartParts['board'] }
  sessions: AutopilotParts['sessions'] & Pick<Sessions, 'sessionIdOfAttachId'>
  worktrees: AutopilotParts['worktrees'] & UnattendedStartParts['worktrees']
}

/**
 * Der Start ohne Klick (always-on-agents/03) mit denselben Teilen wie der Start
 * aus dem Dialog, dazu die Wächter (`autopilotOf`). `expose`: nur der E2E-Einstieg.
 */
export function autopilotWiring(
  parts: SharedParts,
  { board, sessions, worktrees }: AutopilotOwners,
  expose?: (start: UnattendedStart) => void
) {
  const { nativeFolders, ...shared } = parts
  const start = unattendedStartOf({
    ...shared,
    claimAutomationFolder: (root, cwd) => reserveAutomaticFolder(nativeFolders, root, cwd),
    board: board.state,
    worktrees,
    sessionIdOf: sessions.sessionIdOfAttachId,
    markAutomatic: sessions.markAutomatic
  })
  expose?.(start)
  return autopilotOf({ ...parts, start, board, worktrees, sessions })
}
