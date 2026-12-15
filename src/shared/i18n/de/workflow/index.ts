/** Texte: siehe ../../index.ts. Abschnitt `workflow`, nach Bereichen geteilt. */
import { ticketNotes } from './ticket-notes'
import { reviewList } from './review-list'
import { review } from './review'
import { board } from './board'
import { ticket } from './ticket'
import { dialogs } from './dialogs'
import { settings } from './settings'
import { session } from './session'

export const workflow = {
  ticketNotes,
  reviewList,
  review,
  ...board,
  ...ticket,
  ...dialogs,
  ...settings,
  ...session
}
