/** Die Antworten auf Fragen der Agenten aus Sicht der Handyseite. Teil von `fake-computer.ts`. */
import type { RemoteView } from '@src/shared/remote'
import type { RemoteAnswer, RemoteAnswered } from '@src/shared/remote/question'

export function fakeQuestions(views: ReadonlyMap<string, RemoteView>, allowed: () => boolean) {
  /** Vorbereitete Antworten der Reihe nach; ohne eine gilt, was das Handy schickt. */
  const answered: (RemoteAnswered | 'lost')[] = []
  function answer(order: RemoteAnswer): Response {
    if (!allowed()) return new Response('', { status: 403 })
    const next = answered.shift()
    if (next === 'lost') throw new TypeError('Failed to fetch')
    return Response.json(next ?? take(order))
  }
  function take({ session, question: id, answer: given }: RemoteAnswer): RemoteAnswered {
    const question = views.get(session)?.questions?.find((one) => one.id === id)
    if (!question) return { reason: 'gone' }
    if (question.state !== 'open' || question.version !== given.version) return { taken: false, question }
    question.state = given.action === 'decline' ? 'declined' : 'answered'
    if (given.action === 'option') question.answer = { optionId: given.optionId }
    if (given.action === 'own') question.answer = { text: given.text }
    return { taken: true, question }
  }
  return { answered, answer }
}
