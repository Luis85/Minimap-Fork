import { reservedSlots } from '../../shared/autopilot/slots'
import { SETTLE_MS } from '../../shared/autopilot/watch'
import type { AbsolutePath } from '../../shared/brands'
import { ticketWorktreeAmong } from '../../shared/git/worktree-preselect'
import { folderKey } from '../../shared/path-containment'
import { isLiveSession, sessionLookup } from '../../shared/workflow/board'
import { ticketLocation } from '../../shared/workflow/markdown'
import { ticketClaim } from '../../shared/workflow/ticket-claim'
import type { AutopilotDependencies } from './watcher-dependencies'

type HeldParts = Pick<
  AutopilotDependencies,
  'store' | 'runs' | 'workflowConfigOf' | 'boardOf' | 'worktreesOf' | 'sessionsOf' | 'now' | 'platform'
>

/** Die Sessions, die der Autopilot für das Ticket startete: aus offenen Läufen und Fehlstarts, deren Session läuft. */
function startedSessions({ store, runs }: HeldParts, root: AbsolutePath, ticket: string) {
  const open = runs.runs(root).filter((run) => run.ticket === ticket && run.end === undefined)
  const failed = store.memory(root).failures.filter((one) => one.ticket === ticket)
  return [...open.map(({ sessionId, start: at }) => ({ sessionId, at })), ...failed].flatMap(({ sessionId, at }) =>
    sessionId === undefined ? [] : [{ sessionId, at }]
  )
}

/** Der Worktree des Tickets, wenn die Worktrees schon gemeldet sind. */
function worktreeOf({ worktreesOf }: HeldParts, root: AbsolutePath, ticket: string) {
  const location = ticketLocation(ticket)
  return location && ticketWorktreeAmong(worktreesOf(root) ?? [], location)
}

/**
 * Hält eine Session das Ticket (workflows/28)? Für andere Wege, die es starten wollen, nach derselben Regel wie die
 * Warteschlange (`ticketClaim`): eine verknüpfte Session, die eines Laufs des Autopiloten oder eine lebende im
 * Worktree des Tickets. Ist der Status der Sessions nicht bekannt, gilt es als gehalten. Eine Session, die die Liste
 * noch nicht nennt, zählt `SETTLE_MS` lang; danach gibt es sie nicht mehr, und ein offener Lauf sperrt nicht ewig.
 */
export async function ticketHeld(deps: HeldParts, root: AbsolutePath, ticket: string): Promise<boolean> {
  const now = deps.now()
  // `claude --bg` lief, die Session ist noch nicht gefunden.
  const failures = deps.store.memory(root).failures.filter((failed) => failed.ticket === ticket)
  if (reservedSlots(failures, now) > 0) return true
  const board = await deps.boardOf(root, (await deps.workflowConfigOf(root)).root)
  const linked = board.tickets.find(({ path }) => path === ticket)?.sessions ?? []
  const started = startedSessions(deps, root, ticket)
  const worktree = worktreeOf(deps, root, ticket)
  if (!linked.length && !started.length && !worktree) return false
  const sessions = await deps.sessionsOf(root, true)
  if (!sessions) return true
  const find = sessionLookup(sessions)
  const own = started.filter(({ sessionId, at }) => find(sessionId) || now < at + SETTLE_MS)
  if (ticketClaim({ sessions: [...linked, ...own.map(({ sessionId }) => sessionId)] }, find)) return true
  const inside = worktree && folderKey(worktree.path, deps.platform)
  return sessions.some(
    (session) => isLiveSession(session) && !!session.worktree && folderKey(session.worktree, deps.platform) === inside
  )
}
