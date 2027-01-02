/**
 * `agent-questions` (Haupt, ein Anbieter, remote-control/431): was Agenten eines Projekts den Nutzer fragen, lesen und
 * beantworten, ohne Fenster. Fassung, Ablauf und Antwortschema prüft der Anbieter wie am Rechner; ob der Aufrufer
 * antworten darf, prüft der Aufrufer. Eine Antwort ist nie die Freigabe für ein Werkzeug.
 */
import * as v from 'valibot'
import { MAX_PATH } from '../contract/values'
import { ANSWER_HOLDS } from '../interactions/answer-hold'
import { interactionEventIdSchema } from '../interactions/ids'
import { defineCapability, method } from './define'

const path = v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_PATH), v.brand('AbsolutePath'))
const version = v.pipe(v.number(), v.safeInteger(), v.minValue(1))

const glance = v.object({
  id: v.string(),
  version,
  /** Der Chat, dessen Agent fragt. */
  session: v.string(),
  title: v.string(),
  /** `open` heißt: Noch niemand hat diese Fassung beantwortet, auch nicht mit eigenen Worten. */
  state: v.picklist(['open', 'answered', 'declined', 'expired', 'closed']),
  /** Der Agent arbeitet erst nach der Antwort weiter. */
  blocking: v.boolean(),
  /** Seit wann es diese Fassung gibt. */
  askedAt: v.number()
})
export type QuestionGlance = v.InferOutput<typeof glance>

export const agentQuestionSchema = v.object({
  ...glance.entries,
  /** Die Art der Frage, etwa `choice` oder `custom`; die Oberfläche nennt damit, was sie nicht zeigen kann. */
  kind: v.string(),
  text: v.optional(v.string()),
  /** Nur bei einer Auswahlfrage: Eine davon ist die Antwort. */
  options: v.optional(v.array(v.object({ id: v.string(), label: v.string(), description: v.optional(v.string()) }))),
  recommendedId: v.optional(v.string()),
  /** Bei jeder anderen Frage: was der Agent dazu schrieb, zum Lesen. Beantworten lässt sie sich nur am Rechner. */
  outline: v.optional(v.array(v.object({ text: v.string(), depth: v.picklist([0, 1]) }))),
  /** Die Antwort, die gilt, gleich von welchem Gerät. */
  answer: v.optional(v.object({ optionId: v.optional(v.string()), text: v.optional(v.string()) })),
  /** Warum der Agent die Antwort noch nicht hat (remote-control/432); fehlt, wenn er sie hat oder gerade bekommt. */
  hold: v.optional(v.picklist(ANSWER_HOLDS))
})
export type AgentQuestion = v.InferOutput<typeof agentQuestionSchema>

/** So lang darf eine eigene Antwort sein. */
const MAX_OWN = 10_000
/** Dieselbe `eventId` noch einmal ist dieselbe Antwort, etwa nach einem Abbruch der Verbindung. */
const shown = { version, eventId: interactionEventIdSchema }
export const questionAnswerSchema = v.variant('action', [
  v.object({ ...shown, action: v.literal('option'), optionId: v.pipe(v.string(), v.maxLength(200)) }),
  v.object({
    ...shown,
    action: v.literal('own'),
    text: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(MAX_OWN))
  }),
  v.object({ ...shown, action: v.literal('decline') })
])
export type QuestionAnswer = v.InferOutput<typeof questionAnswerSchema>

/** Eine gespeicherte Antwort, die der Agent noch nicht bestätigte (remote-control/432). */
const pendingAnswer = v.object({
  id: v.string(),
  eventId: v.string(),
  session: v.string(),
  title: v.string(),
  /**
   * `waiting`: Der Agent wartet gerade auf sie und bekommt sie gleich. `off`: Hier darf er keine Fragen lesen. `fetched`: Er
   * hat sie, bestätigte sie aber noch nicht.
   */
  state: v.picklist(['ready', 'waiting', 'off', 'fetched'])
})
export type PendingAnswer = v.InferOutput<typeof pendingAnswer>

export const agentQuestions = defineCapability({
  name: 'agent-questions',
  rule: 'one',
  main: {
    methods: {
      list: method({
        input: v.object({ root: path }),
        output: v.array(glance),
        reasons: ['unreadable'],
        sync: false
      }),
      read: method({
        input: v.object({ root: path, id: v.string() }),
        output: agentQuestionSchema,
        reasons: ['missing'],
        sync: false
      }),
      answer: method({
        input: v.object({ root: path, id: v.string(), answer: questionAnswerSchema }),
        output: v.object({
          /** `false`: Die Frage hat eine neue Fassung, oder eine andere Antwort war zuerst da. `question` zeigt sie. */
          taken: v.boolean(),
          question: agentQuestionSchema
        }),
        reasons: ['missing', 'invalid', 'unsaved', 'uncertain'],
        sync: false,
        writes: { maybe: 'uncertain' }
      }),
      /** Was in diesem Projekt noch zu seinem Agenten muss, das Älteste zuerst. */
      pending: method({
        input: v.object({ root: path }),
        output: v.array(pendingAnswer),
        reasons: ['unreadable'],
        sync: false
      }),
      /** Merkt sich, warum die Antwort noch nicht ankam, damit jede Oberfläche es zeigt; ohne `hold` ist nichts im Weg. */
      held: method({
        input: v.object({ root: path, id: v.string(), hold: v.optional(v.picklist(ANSWER_HOLDS)) }),
        output: v.literal(true),
        reasons: [],
        sync: false
      })
    }
  }
})
