/**
 * Der Rückweg eines Kurztyps (agent-driven-interactions/42, Q89): Der Baustein
 * im App-Rahmen ist vertrauenswürdig und hat keinen Gast; die Auswahl, die er
 * zeigt, ist die Auswahl, die er sendet. Daraus wird über denselben Weg wie
 * bei der Custom-Seite (`submissionOf`) die Übermittlung für den Controller:
 * `send` ergibt `answer` mit der Nutzlast des Kurztyps, `decline` und `own`
 * ergeben `declined` und `custom_answer` und wählen nie eine Option.
 */
import { submissionOf, type FrameSend } from '../frame'
import type { Interaction } from '../interaction'

export const quickSubmissionOf = (interaction: Interaction, send: FrameSend) =>
  submissionOf(interaction, send, send.action === 'send' ? send.optionId : undefined)
