/**
 * Sessions an Tickets und Features für den, der ohne Fenster verknüpft (remote-control/238). Eine neue Verknüpfung merkt
 * sich nur der Rechner (`BoardSessions`, 265); gelöst wird sie auch aus der Datei (`sessions:`), wenn sie dort noch steht.
 * Das ist kein Ereignis des Tickets (`BoardState.linked`): Sonst starteten Autopiloten.
 */
import { childEntry, type AbsolutePath, type EntryPath, type SessionId } from '../../shared/brands'
import type { LinkRef, LinkWish } from '../../shared/sessions/chat-links'
import type { Change } from '../../shared/workflow/apply-change'
import { isArchived, isClosed } from '../../shared/workflow/board'
import type { Ticket, WorkflowSnapshot } from '../../shared/workflow/model'
import type { LinkTarget } from '../ports/chat-links'
import type { BoardSession } from '../ports/board-sessions'
import type { BoardWrite } from './board'
import { looseFrom, namedTickets, ticketId, withBoardSessions } from './board-sessions'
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
      ...{ sessions: ticket.sessions, at: ticket.path },
      ...(ticket.onlyLinked && { onlyLinked: ticket.onlyLinked })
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

/** Löst die Sessions auch aus der Datei des Tickets. */
async function unlinkTicket(write: BoardWrite, ticket: Ticket, sessionIds: readonly SessionId[]): Promise<boolean> {
  const { state, files, environmentPath } = write
  const copy = await ticketCopy(files, environmentPath, ticket.path, state.worktreesOf?.(environmentPath) ?? [])
  let before: string | undefined
  // Ohne erwarteten Stand: Ändert jemand die Datei zugleich, rechnet es auf dessen Fassung noch einmal.
  const change: Change = { kind: 'unlinkSession', sessionIds: [...sessionIds] }
  const result = await writeTicket(write, ticket.path, undefined, change, copy, async ({ hash }) => {
    before = hash
    return true
  })
  if (result.kind !== 'saved') return false
  if (before !== undefined && before !== result.ticket.hash) state.linked?.note(ticket.path, before, result.ticket.hash)
  return true
}

const namedOf = ({ tickets, features }: WorkflowSnapshot, kind: LinkRef['kind']) =>
  kind === 'ticket' ? namedTickets(tickets) : kind === 'feature' ? features : []

/**
 * Verknüpft viele in einem Zug, ohne eine Datei anzufassen. Ohne `working` ist die Session mit einem Ticket bloß
 * verknüpft. Je Ziel `false`, wenn es fehlt; alle, wenn es sich nicht speichern ließ.
 */
export function linkOnBoard(
  { state, environmentPath }: BoardWrite,
  board: WorkflowSnapshot,
  wishes: readonly LinkWish[],
  session: SessionId
): boolean[] {
  const rows = wishes.map(({ kind, id, working }): BoardSession | undefined => {
    const target = namedOf(board, kind).find((one) => one.id === id)
    if (!target || (kind !== 'ticket' && kind !== 'feature')) return undefined
    return { kind, id, title: target.title, session, ...(kind === 'ticket' && !working && { linked: true as const }) }
  })
  const saved = state.sessions?.link(
    environmentPath,
    rows.filter((row) => row !== undefined)
  )
  return rows.map((row) => row !== undefined && saved === true)
}

/** Das Ziel, wie es in den Dateien steht. */
function onBoard({ tickets, features }: WorkflowSnapshot, { kind, id }: LinkRef) {
  const ticket = kind === 'ticket' ? tickets.find((one) => ticketId(one) === id) : undefined
  if (ticket) return { kind: 'ticket' as const, id, title: ticket.title, sessions: ticket.sessions, ticket }
  const feature = kind === 'feature' ? features.find((one) => one.id === id) : undefined
  return feature && { kind: 'feature' as const, id, title: feature.title, sessions: feature.sessions }
}

type BoardTarget = NonNullable<ReturnType<typeof onBoard>>

/**
 * Löst alle Kennungen der Session von diesen Zielen. Nur wo eine in der Datei steht, ändert es sie; alle anderen löst es
 * in einem Zug. Je Ziel `false`, wenn es fehlt oder sich nicht speichern ließ.
 */
export async function unlinkOnBoard(
  write: BoardWrite,
  board: WorkflowSnapshot,
  targets: readonly LinkRef[],
  sessionIds: readonly SessionId[]
): Promise<boolean[]> {
  const found = targets.map((target) => onBoard(board, target))
  const outcomes = new Map<BoardTarget, boolean>()
  const loose: ((row: BoardSession) => boolean)[] = []
  for (const one of found) {
    if (!one) continue
    if (!one.sessions.some((id) => sessionIds.includes(id)))
      loose.push(looseFrom(one.kind, one, sessionIds, namedOf(board, one.kind)))
    else if ('ticket' in one) outcomes.set(one, await unlinkTicket(write, one.ticket, sessionIds))
    else outcomes.set(one, (await unlinkFeatureSession(write, { feature: one.id, sessionIds })).kind === 'saved')
  }
  const gone = (row: BoardSession) => loose.some((held) => held(row))
  const saved = !loose.length || (write.state.sessions?.unlink(write.environmentPath, gone) ?? true)
  return found.map((one) => !!one && (outcomes.get(one) ?? saved))
}
