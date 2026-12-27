/**
 * Sessions an Tickets und Features für den, der ohne Fenster verknüpft (remote-control/238). Eine neue Verknüpfung merkt
 * sich nur der Rechner (`BoardSessions`, 265); gelöst wird sie auch aus der Datei (`sessions:`), wenn sie dort noch steht.
 * Das ist kein Ereignis des Tickets (`BoardState.linked`): Sonst starteten Autopiloten.
 */
import { childEntry, type AbsolutePath, type EntryPath, type SessionId } from '../../shared/brands'
import type { LinkRef } from '../../shared/sessions/chat-links'
import { isArchived, isClosed } from '../../shared/workflow/board'
import type { WorkflowSnapshot } from '../../shared/workflow/model'
import type { LinkTarget } from '../ports/chat-links'
import type { BoardSession } from '../ports/board-sessions'
import type { BoardWrite } from './board'
import { ticketId, withBoardSessions } from './board-sessions'
import { unlinkFeatureSession } from './write-spec'
import { writeTicket } from './write-ticket'
import { ticketCopy } from './worktree-board'

/** Wo `sessions:` eines Ziels steht, ab dem Projekt; beim Ticket womöglich in einem Worktree. */
function fileOf(root: AbsolutePath, entry: EntryPath, worktree: string | undefined): string {
  if (worktree === undefined) return entry
  const inside = worktree.startsWith(`${root}/`) || worktree.startsWith(`${root}\\`)
  return `${(inside ? worktree.slice(root.length + 1) : worktree).replaceAll('\\', '/')}/${entry}`
}

/** Die Ziele des Boards; `rows`: was der Rechner sich dazu merkt. */
export function boardTargets(
  root: AbsolutePath,
  inFiles: WorkflowSnapshot,
  rows: readonly BoardSession[]
): LinkTarget[] {
  const { tickets, features } = withBoardSessions(inFiles, rows)
  const written = (sessions: readonly string[], file: string) => sessions.length > 0 && { written: { file, sessions } }
  return [
    ...tickets.map((ticket, at) => ({
      ...{ kind: 'ticket' as const, id: ticketId(ticket), title: ticket.title },
      ...written(inFiles.tickets[at]!.sessions, fileOf(root, ticket.path, ticket.worktree)),
      ...((isClosed(ticket) || isArchived(ticket)) && { state: 'done' as const }),
      ...{ sessions: ticket.sessions, at: ticket.path }
    })),
    ...features.map(({ id, title, path, sunset, sessions }, at) => ({
      ...written(inFiles.features[at]!.sessions, childEntry(path, 'spec.md')),
      ...{ kind: 'feature' as const, id, title, ...(sunset && { state: 'closed' as const }) },
      sessions
    }))
  ]
}

/** Die Datei, die das Board zeigt: beim Ticket auch die in einem Worktree. */
export async function boardSource(
  { state, files, environmentPath: root }: BoardWrite,
  { tickets, features }: WorkflowSnapshot,
  { kind, id }: LinkRef
): Promise<{ root: AbsolutePath; entry: EntryPath } | undefined> {
  if (kind === 'ticket') {
    const entry = tickets.find((one) => ticketId(one) === id)?.path
    return entry && { root: (await ticketCopy(files, root, entry, state.worktreesOf?.(root) ?? [])) ?? root, entry }
  }
  const feature = kind === 'feature' ? features.find((one) => one.id === id) : undefined
  const entry = feature && childEntry(feature.path, 'spec.md')
  return entry && { root, entry }
}

async function unlinkTicket(
  write: BoardWrite,
  board: WorkflowSnapshot,
  id: string,
  sessionIds: SessionId[]
): Promise<boolean> {
  const { state, files, environmentPath } = write
  const ticket = board.tickets.find((one) => ticketId(one) === id)
  if (!ticket) return false
  const copy = await ticketCopy(files, environmentPath, ticket.path, state.worktreesOf?.(environmentPath) ?? [])
  let before: string | undefined
  // Ohne erwarteten Stand: Ändert jemand die Datei zugleich, rechnet es auf dessen Fassung noch einmal.
  const change = { kind: 'unlinkSession', sessionIds } as const
  const result = await writeTicket(write, ticket.path, undefined, change, copy, async ({ hash }) => {
    before = hash
    return true
  })
  if (result.kind !== 'saved') return false
  if (before !== undefined && before !== result.ticket.hash) state.linked?.note(ticket.path, before, result.ticket.hash)
  return true
}

/** Verknüpft, ohne eine Datei anzufassen. `false`: Es ließ sich nicht speichern, oder das Ziel fehlt. */
export function linkOnBoard(
  { state, environmentPath }: BoardWrite,
  { tickets, features }: WorkflowSnapshot,
  { kind, id }: LinkRef,
  session: SessionId
): boolean {
  if (kind !== 'ticket' && kind !== 'feature') return false
  const target = kind === 'ticket' ? tickets.find((one) => ticketId(one) === id) : features.find((one) => one.id === id)
  if (!target) return false
  return state.sessions?.link(environmentPath, { kind, id, title: target.title, session }) ?? false
}

/** Löst alle Kennungen der Session. `false`: Es ließ sich nicht speichern, oder das Ziel fehlt. */
export async function unlinkOnBoard(
  write: BoardWrite,
  board: WorkflowSnapshot,
  { kind, id }: LinkRef,
  sessionIds: readonly SessionId[]
): Promise<boolean> {
  if (kind === 'ticket') return unlinkTicket(write, board, id, [...sessionIds])
  return (await unlinkFeatureSession(write, { feature: id, sessionIds })).kind === 'saved'
}
