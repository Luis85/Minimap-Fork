import { reservedSlots } from '../../shared/autopilot/slots'
import { SETTLE_MS } from '../../shared/autopilot/watch'
import type { AbsolutePath } from '../../shared/brands'
import { ticketWorktreeAmong } from '../../shared/git/worktree-preselect'
import { folderKey } from '../../shared/path-containment'
import { isLiveSession, sessionLookup } from '../../shared/workflow/board'
import { ticketLocation } from '../../shared/workflow/markdown'
import { ticketClaim, ticketKey } from '../../shared/workflow/ticket-claim'
import type { AutopilotDependencies } from './watcher-dependencies'

type HeldParts = Pick<
  AutopilotDependencies,
  'store' | 'runs' | 'workflowConfigOf' | 'boardOf' | 'worktreesOf' | 'sessionsOf' | 'chatsOf' | 'now' | 'platform'
>

/** Die Sessions, die der Autopilot für das Ticket startete: aus offenen Läufen und Fehlstarts, deren Session läuft. */
function startedSessions({ store, runs }: HeldParts, root: AbsolutePath, same: (ticket: string) => boolean) {
  const open = runs.runs(root).filter((run) => same(run.ticket) && run.end === undefined)
  const failed = store.memory(root).failures.filter((one) => same(one.ticket))
  return [...open.map(({ sessionId, start: at }) => ({ sessionId, at })), ...failed].flatMap(({ sessionId, at }) =>
    sessionId === undefined ? [] : [{ sessionId, at }]
  )
}

/** Ob ein anderer Pfad dieses Ticket meint (`ticketKey`). */
function sameTicket({ platform }: HeldParts, root: AbsolutePath, ticket: string) {
  const key = ticketKey(root, ticket, platform)
  return (other: string) => ticketKey(root, other, platform) === key
}

/** Der Worktree des Tickets, wenn die Worktrees schon gemeldet sind. */
function worktreeOf({ worktreesOf }: HeldParts, root: AbsolutePath, ticket: string) {
  const location = ticketLocation(ticket)
  return location && ticketWorktreeAmong(worktreesOf(root) ?? [], location)
}

/**
 * Hält eine Session das Ticket (workflows/28)? Für andere Wege, die es starten wollen, nach derselben Regel wie die
 * Warteschlange (`ticketClaim`): eine verknüpfte Session, die eines Laufs des Autopiloten oder eine lebende im
 * Worktree des Tickets. `unknown`, solange der Status der Sessions nicht bekannt ist und eine das Ticket halten könnte;
 * ohne Claude auf dem Rechner (`withoutClaude`) zählen allein die Chats der App. Eine Session, die die Liste
 * noch nicht nennt, zählt `SETTLE_MS` lang; danach gibt es sie nicht mehr, und ein offener Lauf sperrt nicht ewig.
 */
export async function ticketHeld(
  deps: HeldParts,
  root: AbsolutePath,
  ticket: string,
  withoutClaude: () => Promise<boolean>
): Promise<'free' | 'held' | 'unknown'> {
  const same = sameTicket(deps, root, ticket)
  const now = deps.now()
  // `claude --bg` lief, die Session ist noch nicht gefunden.
  const failures = deps.store.memory(root).failures.filter((failed) => same(failed.ticket))
  if (reservedSlots(failures, now) > 0) return 'held'
  const board = await deps.boardOf(root, (await deps.workflowConfigOf(root)).root)
  const linked = board.tickets.find(({ path }) => same(path))?.sessions ?? []
  const started = startedSessions(deps, root, same)
  const worktree = worktreeOf(deps, root, ticket)
  if (!linked.length && !started.length && !worktree) return 'free'
  const listed = await deps.sessionsOf(root, true)
  const sessions = listed ?? ((await withoutClaude()) ? deps.chatsOf(root) : undefined)
  if (!sessions) return 'unknown'
  const find = sessionLookup(sessions)
  const own = started.filter(({ sessionId, at }) => find(sessionId) || now < at + SETTLE_MS)
  if (ticketClaim({ sessions: [...linked, ...own.map(({ sessionId }) => sessionId)] }, find)) return 'held'
  const inside = worktree && folderKey(worktree.path, deps.platform)
  const alive = sessions.some(
    (session) => isLiveSession(session) && !!session.worktree && folderKey(session.worktree, deps.platform) === inside
  )
  return alive ? 'held' : 'free'
}
