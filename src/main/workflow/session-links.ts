/**
 * Sessions an Tickets und Features (`sessions:` in ihren Dateien) für den, der ohne Fenster verknüpft (remote-control/238).
 * Gelesen und geschrieben wird die Fassung, die das Board zeigt. Eine Verknüpfung verschiebt kein Ticket, und ihre Änderung
 * an der Datei ist kein Ereignis des Tickets (`BoardState.linked`): Sonst starteten Autopiloten.
 */
import { childEntry, type AbsolutePath, type EntryPath, type SessionId } from '../../shared/brands'
import type { LinkRef } from '../../shared/sessions/chat-links'
import { isArchived, isClosed } from '../../shared/workflow/board'
import type { Change } from '../../shared/workflow/apply-change'
import type { WorkflowSnapshot } from '../../shared/workflow/model'
import type { LinkTarget } from '../ports/chat-links'
import type { BoardWrite } from './board'
import { linkFeatureSession, unlinkFeatureSession } from './write-spec'
import { writeTicket } from './write-ticket'
import { ticketCopy } from './worktree-board'

export function boardTargets({ tickets, features }: Pick<WorkflowSnapshot, 'tickets' | 'features'>): LinkTarget[] {
  return [
    ...tickets.map((ticket) => ({
      ...{ kind: 'ticket' as const, id: `${ticket.feature}/${ticket.number}`, title: ticket.title },
      ...((isClosed(ticket) || isArchived(ticket)) && { state: 'done' as const }),
      ...{ sessions: ticket.sessions, at: ticket.path }
    })),
    ...features.map(({ id, title, sunset, sessions }) => ({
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
    const entry = tickets.find(({ feature, number }) => `${feature}/${number}` === id)?.path
    return entry && { root: (await ticketCopy(files, root, entry, state.worktreesOf?.(root) ?? [])) ?? root, entry }
  }
  const feature = kind === 'feature' ? features.find((one) => one.id === id) : undefined
  const entry = feature && childEntry(feature.path, 'spec.md')
  return entry && { root, entry }
}

/** `link`: die Session kommt dazu; `unlink`: alle Kennungen der Session gehen. */
export type SessionLinkChange = { link: SessionId } | { unlink: readonly SessionId[] }

async function changeTicket(write: BoardWrite, board: WorkflowSnapshot, id: string, change: Change): Promise<boolean> {
  const { state, files, environmentPath } = write
  const ticket = board.tickets.find(({ feature, number }) => `${feature}/${number}` === id)
  if (!ticket) return false
  const copy = await ticketCopy(files, environmentPath, ticket.path, state.worktreesOf?.(environmentPath) ?? [])
  let before: string | undefined
  // Ohne erwarteten Stand: Ändert jemand die Datei zugleich, rechnet es auf dessen Fassung noch einmal.
  const result = await writeTicket(write, ticket.path, undefined, change, copy, async ({ hash }) => {
    before = hash
    return true
  })
  if (result.kind !== 'saved') return false
  if (before !== undefined) state.linked?.note(ticket.path, before, result.ticket.hash)
  return true
}

/** `false`: Es ließ sich nicht schreiben, oder das Ziel fehlt. */
export async function changeBoardLink(
  write: BoardWrite,
  board: WorkflowSnapshot,
  { kind, id }: LinkRef,
  change: SessionLinkChange
): Promise<boolean> {
  if (kind === 'ticket')
    return changeTicket(
      write,
      board,
      id,
      'link' in change
        ? { kind: 'linkSession', sessionId: change.link }
        : { kind: 'unlinkSession', sessionIds: [...change.unlink] }
    )
  const result =
    'link' in change
      ? await linkFeatureSession(write, { feature: id, sessionId: change.link })
      : await unlinkFeatureSession(write, { feature: id, sessionIds: change.unlink })
  return result.kind === 'saved'
}
