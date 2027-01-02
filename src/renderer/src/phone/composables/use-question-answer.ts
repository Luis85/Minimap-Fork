/** Die Antwort auf eine Frage eines Agenten, vom Wählen bis zur Zusage des Rechners (remote-control/431). */
import { ref } from 'vue'
import { eventIdFrom } from '../../../../shared/interactions/ids'
import type { RemoteAnswer, RemoteQuestion } from '../../../../shared/remote/question'
import { answerQuestion } from '../api/questions'
import { useConnection } from './use-connection'

export type GivenAnswer =
  | { action: 'option'; optionId: string }
  | { action: 'own'; text: string }
  | { action: 'decline' }
/** Dass es eine neue Fassung gibt, sagt die Karte selbst. */
type Problem = 'earlier' | 'gone' | 'invalid' | 'failed' | 'uncertain' | 'offline' | 'right'

export function useQuestionAnswer(session: string, renew: (question: RemoteQuestion) => void) {
  const { send } = useConnection()
  /** Diese Antwort ist unterwegs. */
  const underway = ref<GivenAnswer['action']>()
  const problem = ref<Problem>()
  /** Von der letzten ist offen, ob sie ankam; unverändert geht sie unter derselben Kennung hinaus. */
  let open: { content: string; eventId: string } | undefined

  /** `true`, wenn diese Antwort gilt. */
  async function answer({ id, version }: RemoteQuestion, given: GivenAnswer): Promise<boolean> {
    if (underway.value) return false
    const content = JSON.stringify([version, given])
    const eventId = open?.content === content ? open.eventId : crypto.randomUUID()
    underway.value = given.action
    problem.value = undefined
    const order = { session, question: id, answer: { version, eventId: eventIdFrom(eventId)!, ...given } }
    const result = await answerQuestion(send, order satisfies RemoteAnswer)
    underway.value = undefined
    if ('reason' in result) {
      const { reason } = result
      open = reason === 'offline' || reason === 'uncertain' || reason === 'failed' ? { content, eventId } : undefined
      problem.value = reason
      return false
    }
    open = undefined
    if (!result.taken && result.question.state !== 'open') problem.value = 'earlier'
    renew(result.question)
    return result.taken
  }
  return { answer, underway, problem }
}
