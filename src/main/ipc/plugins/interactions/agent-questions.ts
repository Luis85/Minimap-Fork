/**
 * Die Fragen der Agenten eines Projekts für den Kern (Fähigkeit `agent-questions`, remote-control/431): dieselben Fragen
 * aus demselben Speicher wie im Rahmen, und eine Antwort nimmt denselben Weg (`answers.ts`). Ein Entwurf bleibt auf dem
 * Gerät, das ihn schreibt; hier kommt nur an, was der Nutzer sendet.
 */
import type { ImplOf } from '../../../../shared/capabilities'
import type {
  AgentQuestion,
  PendingAnswer,
  QuestionAnswer,
  QuestionGlance
} from '../../../../shared/capabilities/agent-questions'
import type { AbsolutePath } from '../../../../shared/brands'
import { sentAnswerOf } from '../../../../shared/interactions/custom-page'
import type { FrameSend } from '../../../../shared/interactions/frame'
import type { DeliveryStatus } from '../../../../shared/interactions/delivery'
import { frameQuestionOf } from '../../../../shared/interactions/frame-question'
import { finalReason, type Interaction } from '../../../../shared/interactions/interaction'
import { outlineOf } from '../../../../shared/interactions/outline'
import { createAnswers } from '../../../interaction-frame'
import { asksUser, type AnswerHolds, type StoredController } from '../../../interaction-mcp'

type Questions = ImplOf<'agent-questions', 'main'>

const sendOf = ({ version, eventId, ...answer }: QuestionAnswer): FrameSend => {
  const shown = { version, eventId }
  if (answer.action === 'decline') return { ...shown, action: 'decline' }
  if (answer.action === 'own') return { ...shown, action: 'own', text: answer.text }
  return { ...shown, action: 'send', optionId: answer.optionId }
}

/** Was der Nutzer sagt. Ein Ablauf oder ein Schließen setzt keinen Agenten in Gang. */
const ANSWERS: readonly string[] = ['answer', 'custom_answer', 'request', 'feedback', 'correction', 'declined']

interface QuestionParts {
  controller: Pick<
    StoredController,
    'interactionsOf' | 'versionTimes' | 'book' | 'submit' | 'viewOf' | 'deliveries' | 'isReadable'
  >
  now: () => number
  /** Ob Agenten in diesem Projekt Fragen lesen dürfen. */
  enabled(root: AbsolutePath): boolean
  holds: AnswerHolds
}

export function agentQuestionsOf({ controller, now, enabled, holds }: QuestionParts): Questions {
  const answers = createAnswers(controller, now)
  const asked = (root: AbsolutePath) => controller.interactionsOf(root).filter(asksUser)
  const found = (root: AbsolutePath, id: string) => asked(root).find((one) => one.id === id)

  /** Eigene Worte lassen die Frage im Vertrag offen; für den Nutzer ist sie damit beantwortet. */
  function stateOf(interaction: Interaction): QuestionGlance['state'] {
    const sent = sentAnswerOf(interaction)
    if (sent) return sent.kind === 'declined' ? 'declined' : 'answered'
    return finalReason(interaction, now())?.reason ?? 'open'
  }

  /** Der Agent hat sie nicht oder bestätigte sie noch nicht. */
  const isUnconfirmed = ({ id, owner }: Interaction): boolean =>
    controller
      .deliveries(owner.environmentId)
      .some(({ interactionId, status }) => interactionId === id && status !== 'waiting')

  function titleOf(interaction: Interaction): string {
    const heading = interaction.title ?? interaction.content['title'] ?? frameQuestionOf(interaction)?.question.text
    return typeof heading === 'string' ? heading : ''
  }

  function glanceOf(interaction: Interaction): QuestionGlance {
    const { id, version, owner, mode } = interaction
    return {
      ...{ id, version, session: owner.sessionId },
      title: titleOf(interaction),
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
    const hold = isUnconfirmed(interaction) ? holds.of(interaction.id) : undefined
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
      }),
      ...(hold && { hold })
    }
  }

  /** Ein angebotenes Ereignis hat sein Agent schon, auch wenn er es nicht bestätigte. */
  function pendingState(root: AbsolutePath, status: DeliveryStatus): PendingAnswer['state'] {
    if (status === 'waiting') return 'waiting'
    if (status === 'offered') return 'fetched'
    return enabled(root) ? 'ready' : 'off'
  }

  /** Was der Agent noch nicht bestätigte. */
  function pendingIn(root: AbsolutePath): PendingAnswer[] {
    const own = new Map(asked(root).map((one) => [one.id, one]))
    return controller.deliveries(root).flatMap(({ interactionId, eventId, sessionId, status, kind }) => {
      const interaction = own.get(interactionId)
      if (!interaction || !ANSWERS.includes(kind)) return []
      const state = pendingState(root, status)
      return [{ id: interactionId, eventId, session: sessionId, title: titleOf(interaction), state }]
    })
  }

  return {
    pending: async ({ root }) => (controller.isReadable(root) ? { value: pendingIn(root) } : { reason: 'unreadable' }),
    async held({ id, hold }) {
      holds.set(id, hold)
      return { value: true }
    },
    list: async ({ root }) =>
      controller.isReadable(root) ? { value: asked(root).map(glanceOf) } : { reason: 'unreadable' },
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
