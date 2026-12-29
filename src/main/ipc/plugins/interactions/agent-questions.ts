/**
 * Die Fragen der Agenten eines Projekts für den Kern (Fähigkeit `agent-questions`, remote-control/431): dieselben Fragen
 * aus demselben Speicher wie im Rahmen, und eine Antwort nimmt denselben Weg (`answers.ts`). Ein Entwurf bleibt auf dem
 * Gerät, das ihn schreibt; hier kommt nur an, was der Nutzer sendet.
 */
import type { ImplOf } from '../../../../shared/capabilities'
import type { AgentQuestion, QuestionAnswer, QuestionGlance } from '../../../../shared/capabilities/agent-questions'
import type { AbsolutePath } from '../../../../shared/brands'
import { sentAnswerOf } from '../../../../shared/interactions/custom-page'
import type { FrameSend } from '../../../../shared/interactions/frame'
import { frameQuestionOf } from '../../../../shared/interactions/frame-question'
import { finalReason, type Interaction } from '../../../../shared/interactions/interaction'
import { outlineOf } from '../../../../shared/interactions/outline'
import { createAnswers } from '../../../interaction-frame'
import type { StoredController } from '../../../interaction-mcp'

type Questions = ImplOf<'agent-questions', 'main'>

const sendOf = ({ version, eventId, ...answer }: QuestionAnswer): FrameSend => {
  const shown = { version, eventId }
  if (answer.action === 'decline') return { ...shown, action: 'decline' }
  if (answer.action === 'own') return { ...shown, action: 'own', text: answer.text }
  return { ...shown, action: 'send', optionId: answer.optionId }
}

export function agentQuestionsOf(
  controller: Pick<StoredController, 'interactionsOf' | 'versionTimes' | 'book' | 'submit' | 'viewOf'>,
  now: () => number
): Questions {
  const answers = createAnswers(controller, now)
  // Berichte und Quiz haben eigene Wege, und was nur zur Kenntnis ist, fragt nichts.
  const asked = (root: AbsolutePath) =>
    controller.interactionsOf(root).filter(({ purpose, mode }) => purpose === 'decision' && mode !== 'informational')
  const found = (root: AbsolutePath, id: string) => asked(root).find((one) => one.id === id)

  /** Eigene Worte lassen die Frage im Vertrag offen; für den Nutzer ist sie damit beantwortet. */
  function stateOf(interaction: Interaction): QuestionGlance['state'] {
    const sent = sentAnswerOf(interaction)
    if (sent) return sent.kind === 'declined' ? 'declined' : 'answered'
    return finalReason(interaction, now())?.reason ?? 'open'
  }

  function glanceOf(interaction: Interaction): QuestionGlance {
    const { id, version, title, content, owner, mode } = interaction
    const heading = title ?? content['title'] ?? frameQuestionOf(interaction)?.question.text
    return {
      ...{ id, version, session: owner.sessionId },
      title: typeof heading === 'string' ? heading : '',
      state: stateOf(interaction),
      blocking: mode === 'blocking',
      askedAt: controller.versionTimes(interaction).at(-1)?.savedAt ?? 0
    }
  }

  function questionOf(interaction: Interaction): AgentQuestion {
    const shown = frameQuestionOf(interaction)
    const { text, options = [], id } = shown?.question ?? {}
    const chosen = shown?.block === 'choice'
    const sent = sentAnswerOf(interaction, chosen ? id : undefined)
    const glance = glanceOf(interaction)
    const outline = chosen ? [] : outlineOf(interaction.content, [glance.title, text ?? ''])
    return {
      ...glance,
      kind: interaction.content.type,
      ...(text !== undefined && { text }),
      ...(chosen && { options }),
      ...(chosen && shown.recommendedId !== undefined && { recommendedId: shown.recommendedId }),
      ...(outline.length && { outline }),
      ...(sent && {
        answer: {
          ...(sent.optionId !== undefined && { optionId: sent.optionId }),
          ...(sent.text !== undefined && { text: sent.text })
        }
      })
    }
  }

  return {
    list: async ({ root }) => ({ value: asked(root).map(glanceOf) }),
    async read({ root, id }) {
      const interaction = found(root, id)
      return interaction ? { value: questionOf(interaction) } : { reason: 'missing' }
    },
    async answer({ root, id, answer }) {
      const interaction = found(root, id)
      if (!interaction) return { reason: 'missing' }
      const again = interaction.events.some(({ eventId }) => eventId === answer.eventId)
      // Die erste Antwort gilt, und nur für die Fassung, die der Nutzer sah.
      if (!again && (interaction.version !== answer.version || stateOf(interaction) !== 'open'))
        return { value: { taken: false, question: questionOf(interaction) } }
      // Eine Seite, die nur der Rechner zeigt, beantwortet niemand mit einer Option, die er ohne sie sah.
      if (answer.action === 'option' && !questionOf(interaction).options) return { reason: 'invalid' }
      const send = sendOf(answer)
      const { version, optionId } = send
      const after = answers.send(interaction, send, { version, ...(optionId !== undefined && { optionId }) })
      if (!('reason' in after)) return { value: { taken: true, question: questionOf(after) } }
      if (after.reason === 'unavailable') return { reason: 'unsaved' }
      return { reason: 'invalid' }
    }
  }
}
