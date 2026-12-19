/**
 * Test-Renderer für Kurztypen (agent-driven-interactions/42): steht für den
 * typisierten Vue-Baustein im App-Rahmen (Q89, Ticket 11). Er zeigt, was der
 * Baustein aus dem Inhalt liest, und schickt eine Aktion des Nutzers über
 * denselben Rückweg wie die App: `quickSubmissionOf`, dann `submit` des Controllers.
 */
import * as v from 'valibot'
import type { StoredController } from '@src/main/interaction-mcp'
import { interactionEventIdSchema, type InteractionId } from '@src/shared/interactions/ids'
import { quickSubmissionOf } from '@src/shared/interactions/quick/submission'
import type { FrameSend } from '@src/shared/interactions/frame'

type Controller = Pick<StoredController, 'book' | 'submit'>

export function quickRenderer(controller: Controller, id: InteractionId) {
  let clicks = 0
  const current = () => {
    const interaction = controller.book().interactions[id]
    if (!interaction) throw new Error(`Keine Interaktion ${id}`)
    return interaction
  }

  /** Eine Aktion für die gezeigte Fassung, mit neuer eventId je Klick wie im Rahmen. */
  function act(send: Omit<FrameSend, 'version' | 'eventId'>) {
    const interaction = current()
    const eventId = v.parse(interactionEventIdSchema, `klick-${id}-${++clicks}`)
    const raw = quickSubmissionOf(interaction, { ...send, version: interaction.version, eventId })
    return 'submission' in raw ? controller.submit(id, raw.submission) : raw
  }

  return {
    /** Was der Baustein zeigt: Titel, Frage und Optionen aus dem Inhalt. */
    view() {
      const { title, content } = current()
      return { title, type: content.type, question: content['question'], options: content['options'] }
    },
    choose: (optionId: string) => act({ action: 'send', optionId }),
    decline: () => act({ action: 'decline' }),
    own: (text: string) => act({ action: 'own', text })
  }
}
