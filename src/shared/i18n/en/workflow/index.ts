/** Texte: siehe ../../index.ts. Abschnitt `workflow`, nach Bereichen geteilt. */
import type { Messages } from '../../de'
import { ticketNotes } from './ticket-notes'
import { review } from './review'
import { runbook } from './runbook'
import { board } from './board'
import { ticket } from './ticket'
import { dialogs } from './dialogs'
import { settings } from './settings'
import { session } from './session'

export const workflow: Messages['workflow'] = {
  ticketNotes,
  review,
  runbook,
  ...board,
  ...ticket,
  ...dialogs,
  ...settings,
  ...session
}
