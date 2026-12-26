/**
 * Anwendungsfall „Die Ticketdatei eines Worktrees zeigen“ (workflow-board/83): die geltende Fassung eines Tickets in
 * einem Feld eines Fensters, nur zum Lesen. Sie tauscht den Inhalt eines Feldes, das es schon gibt, und öffnet keins;
 * darum genügt die Stufe Ansicht (E121). Den Pfad der Fassung nennt ohne Fenster `board.ticket-copy`. Rein.
 */
import * as v from 'valibot'
import { absolutePathSchema } from '../../brands'
import { filledPath, paneId } from '../../contract/values'
import { COMMON_REASONS, defineOperation } from '../define-operation'
import { windowReferenceSchema } from '../view'

export const boardShowTicketCopy = defineOperation({
  id: 'board.show-ticket-copy',
  useCase: 'show-a-ticket-of-a-worktree',
  access: 'view',
  effect: 'navigate',
  needsApp: true,
  input: v.strictObject({
    ticket: filledPath,
    /** Das Feld des Hauptbereichs, etwa `p1`. */
    slot: paneId,
    window: v.optional(windowReferenceSchema.entries.windowId)
  }),
  output: v.strictObject({
    outcome: v.picklist(['shown', 'main', 'stale']),
    /** Der Ordner des Worktrees, aus dem das Feld liest; nur bei `shown`. */
    worktree: v.nullable(absolutePathSchema)
  }),
  reasons: { 'no-window': 'absent', 'not-visible': 'absent', 'not-found': COMMON_REASONS['not-found'] },
  description:
    'Shows the version of a ticket that counts, if it comes from a worktree, read-only in a pane of a Minimap window, ' +
    'and follows it from there. "ticket" is its path from board.show, "slot" the id of the pane, such as p1. It opens ' +
    'no pane: except for the window itself, the pane must show the copy of this ticket already. Outcome shown: "worktree" ' +
    'is the folder it reads. Outcome main: the file of the main folder counts; asked by the window, the pane shows no copy any more, else it stays as it is. Outcome ' +
    'stale: the pane turned to something else meanwhile. Without a window id, the most recently focused window of your ' +
    'environment. no-window: there is none; board.ticket-copy names the file without one. not-visible: this pane does not ' +
    'show the copy of this ticket, or an older one from another worktree. not-found: no such ticket.',
  example: { ticket: '.scratch/checkout/issues/04-pay-by-invoice.md', slot: 'p1' }
})
