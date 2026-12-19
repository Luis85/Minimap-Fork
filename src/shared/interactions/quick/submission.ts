/**
 * Der Rückweg eines Kurztyps (agent-driven-interactions/42, Q89): Der Baustein
 * im App-Rahmen ist vertrauenswürdig und hat keinen Gast; die Auswahl, die er
 * zeigt, ist die Auswahl, die er sendet (`selection`, je Typ eigene Form, bei
 * choice `{ optionId }`). Daraus wird die Übermittlung für den Controller
 * (`submit`): `send` ergibt `answer` mit der Nutzlast des Kurztyps, geprüft am
 * eigenen Nutzschema, falls es eines gibt. `decline` und `own` gehen den Weg
 * der Custom-Seite (`submissionOf`) und wählen nie eine Option; dieselbe
 * `eventId` noch einmal ergibt die gespeicherte Übermittlung.
 */
import { checkAnswer } from '../answer-schema'
import { submissionOf } from '../frame'
import type { InteractionEventId } from '../ids'
import { isFinal, type Interaction } from '../interaction'
import { refuse } from '../reasons'
import { quickAnswerOf } from './read'

interface Shown {
  version: number
  eventId: InteractionEventId
}

/** Eine Aktion im Baustein eines Kurztyps für die gezeigte Fassung. */
export type QuickSend =
  | (Shown & { action: 'send'; selection: unknown })
  | (Shown & { action: 'decline' })
  | (Shown & { action: 'own'; text: string })

export function quickSubmissionOf(interaction: Interaction, send: QuickSend) {
  const known = interaction.events.some((event) => event.eventId === send.eventId)
  if (send.action !== 'send' || known) {
    const text = send.action === 'own' ? { text: send.text } : {}
    return submissionOf(
      interaction,
      { action: send.action, version: send.version, eventId: send.eventId, ...text },
      undefined
    )
  }
  if (interaction.state === 'expired') return refuse('expired')
  if (isFinal(interaction.state)) return refuse('closed')
  const payload = quickAnswerOf(interaction.content, send.selection, interaction.schema)
  if (!payload || (interaction.schema && checkAnswer(interaction.schema, payload)))
    return refuse('invalid_input', '/selection')
  return { submission: { eventId: send.eventId, version: send.version, kind: 'answer', payload } }
}
