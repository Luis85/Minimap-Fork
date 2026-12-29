/**
 * Was jede Änderung an einem Ticket gemeinsam hat (workflow-board/67, 72): das Ticket auf dem Board finden, den Stand
 * danach nennen und eine Ablehnung des Dienstes in einen geschlossenen Grund übersetzen.
 */
import type { AbsolutePath, EntryPath } from '../../../shared/brands'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import { columnOf } from '../../../shared/workflow/board'
import type { Ticket, TicketWriteResult, WorkflowConfig } from '../../../shared/workflow/model'
import { listedPath } from '../../../shared/workflow/paths'
import type { BoardTickets } from '../../ports/board-tickets'

/**
 * Der Pfad der Datei, wenn sie auf dem Board steht, genau so geschrieben. Was `board.show` nicht nennt (ein Ordner, der
 * kein Feature ist, ein Ticket über der Grenze, eine andere Schreibweise auf einem Dateisystem ohne Groß und klein),
 * gibt es hier nicht.
 */
export async function onBoard(
  tickets: BoardTickets,
  environment: AbsolutePath,
  named: string
): Promise<{ path: EntryPath; worktreesKnown: boolean } | undefined> {
  const path = listedPath(named)
  if (path === undefined) return undefined
  const { snapshot, worktreesKnown } = await tickets.read(environment)
  const shown = snapshot.tickets.some((one) => one.path === path) || snapshot.unreadable.includes(path)
  return shown ? { path, worktreesKnown } : undefined
}

/** Das Ticket nach dem Schreiben, wie `changedTicket` es nennt. */
export const changedValue = (ticket: Ticket, config: WorkflowConfig, worktreesKnown: boolean) => ({
  ok: true as const,
  value: {
    ticket: ticket.path,
    status: ticket.status,
    column: columnOf(ticket, config),
    revision: ticket.hash,
    worktreesKnown
  }
})

type Unsaved = Exclude<TicketWriteResult, { kind: 'saved' }>
export type BoardRefusal = Extract<TicketWriteResult, { kind: 'refused' }>['reason']

/** Die Gründe, die jede Änderung haben kann. */
type AnyChange = 'credential-file' | 'not-found' | 'revision-changed' | 'write-failed'

/**
 * Warum die Datei blieb, wie sie ist. `words`: die Gründe der Operation je Ablehnung des Boards. Fehlt eine, kann diese
 * Änderung sie nicht bekommen. `outside` ohne eigenes Wort heißt: Das Ticket liegt für den Aufrufer nicht hier.
 */
export function unchanged<Reason extends string = never>(
  result: Unsaved,
  words: Readonly<Partial<Record<BoardRefusal, Reason>>> = {}
): { reason: Reason | AnyChange; detail?: RefusalDetail } {
  if (result.kind === 'changed') return { reason: result.ticket ? 'revision-changed' : 'not-found' }
  if (result.kind === 'failed') {
    const { reason, entry } = result
    if (reason === 'credential-file') return { reason }
    return reason === 'missing'
      ? { reason: 'not-found' }
      : { reason: 'write-failed', detail: { file: { reason, entry } } }
  }
  return { reason: words[result.reason] ?? (result.reason === 'outside' ? 'not-found' : 'write-failed') }
}
