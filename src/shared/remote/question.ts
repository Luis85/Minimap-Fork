/**
 * Fragen eines Agenten am Handy (remote-control/431): Entscheidungen, die er als eigene Ansicht stellt, nicht die Rückfrage
 * im Verlauf (`remoteRequest`). Fassung, erste Antwort und erlaubte Werte prüft die Erweiterung; hier stehen nur die Form
 * und die Grenzen der Eingabe.
 */
import * as v from 'valibot'
import { agentQuestionSchema, questionAnswerSchema } from '../capabilities/agent-questions'

/** Ohne `session`: Die Frage steht in ihrem Chat. */
export const remoteQuestion = v.omit(agentQuestionSchema, ['session'])
export type RemoteQuestion = v.InferOutput<typeof remoteQuestion>

const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))
export const remoteAnswer = v.strictObject({
  /** Der Chat unter der Kennung, die das Handy kennt. */
  session: id,
  question: id,
  answer: questionAnswerSchema
})
export type RemoteAnswer = v.InferOutput<typeof remoteAnswer>

/**
 * `gone`: Chat, Frage oder Recht ist weg. `invalid`: So lässt sich diese Frage nicht beantworten. `failed`: Die Antwort
 * ist nicht gespeichert. `uncertain`: Vielleicht doch; dieselbe `eventId` noch einmal zu senden ist sicher.
 */
export const ANSWER_REFUSALS = ['gone', 'invalid', 'failed', 'uncertain'] as const
export const remoteAnswered = v.union([
  v.object({
    /** `false`: Diese Antwort zählt nicht; `question` zeigt die neue Fassung oder die Antwort, die gilt. */
    taken: v.boolean(),
    question: remoteQuestion
  }),
  v.object({ reason: v.picklist(ANSWER_REFUSALS) })
])
export type RemoteAnswered = v.InferOutput<typeof remoteAnswered>
