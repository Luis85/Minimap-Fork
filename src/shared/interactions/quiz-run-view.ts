/**
 * Was der App-Rahmen vom Lauf eines Quiz zeigt (agent-driven-interactions/28): Start, Aufgabe, Übersicht oder
 * Auswertung, dazu die abgegebenen Versuche. Der Hauptprozess berechnet die Ansicht aus Inhalt und gespeichertem
 * Versuch; was sie nicht enthält, kennt die Oberfläche nicht.
 *
 * - Ein Hinweistext steht erst nach der Aktion „Hinweis“ darin, nur im Lernmodus.
 * - Lösung, Erklärung und Beleg einer Aufgabe stehen im Lernmodus erst nach „Prüfen“ darin, im Selbsttest erst in
 *   der Auswertung nach der Abgabe.
 * - Eine Auswertung zeigt Lösungen nur, solange der Schlüssel derselbe ist, gegen den der Versuch bewertet wurde.
 * - Punkte sind Hundertstel (`POINT_SCALE`).
 */
import * as v from 'valibot'
import { filledText, localIdSchema } from './ids'
import { QUIZ_MODES, QUIZ_TASK_STATUSES, type FinishedAttempt } from './quiz-attempt'
import type { Quiz, QuizTask } from './quiz-model'
import {
  answerOf,
  currentAttempt,
  failedTasks,
  historyOf,
  isEmptyAnswer,
  quizValueSchema,
  shownAttempt,
  type QuizRunState
} from './quiz-run'
import { activeTasks, quizKeyFingerprint, scoreAttempt } from './quiz-scoring'
import type { QuizContent, QuizItem } from './quick/quiz-content'

const ids = v.array(localIdSchema)
const points = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const text = filledText(2_000)
const value = quizValueSchema

const feedbackSchema = v.object({
  taskId: localIdSchema,
  status: v.picklist(QUIZ_TASK_STATUSES),
  score: points,
  possible: points,
  answer: v.exactOptional(value),
  /** Optionen, Folge, Zuordnung, Lücken, Wahrheitswert oder Text der Lösung; fehlt bei manuell bewertetem Freitext. */
  solution: v.exactOptional(value),
  explanation: v.exactOptional(text),
  evidence: v.exactOptional(text)
})

const summary = {
  attemptId: localIdSchema,
  mode: v.picklist(QUIZ_MODES),
  retryOf: v.exactOptional(localIdSchema),
  state: v.picklist(['no_scorable_tasks', 'provisional', 'final']),
  score: v.exactOptional(points),
  possible: v.exactOptional(points),
  verdict: v.exactOptional(v.picklist(['passed', 'failed', 'no_threshold']))
}

const attemptViewSchema = v.object({
  attemptId: localIdSchema,
  mode: v.picklist(QUIZ_MODES),
  retryOf: v.exactOptional(localIdSchema),
  /** Die aktiven Aufgaben in der Folge des Versuchs; nur sie zählen und nur durch sie führt die Navigation. */
  order: ids,
  at: v.exactOptional(localIdSchema),
  review: v.boolean(),
  marks: ids,
  /** Aktive Aufgaben ohne Antwort (Selbsttest) bzw. ohne Prüfung (Lernen); sie sperren die Abgabe. */
  missing: ids,
  tasks: v.array(
    v.object({
      taskId: localIdSchema,
      answer: v.exactOptional(value),
      hint: v.exactOptional(text),
      feedback: v.exactOptional(feedbackSchema)
    })
  )
})

export const quizRunViewSchema = v.object({
  stage: v.picklist(['start', 'task', 'review', 'result']),
  history: v.array(v.object(summary)),
  attempt: v.exactOptional(attemptViewSchema),
  result: v.exactOptional(
    v.object({ ...summary, pending: v.exactOptional(ids), failed: ids, tasks: v.array(feedbackSchema) })
  )
})

export type QuizRunView = v.InferOutput<typeof quizRunViewSchema>
type Feedback = v.InferOutput<typeof feedbackSchema>
type Summary = QuizRunView['history'][number]
type Value = v.InferOutput<typeof value>

/** Die Lösung zum Zeigen; Freitext hat keine. */
function solutionOf(task: QuizTask): Value | undefined {
  switch (task.kind) {
    case 'single':
      return [task.correct]
    case 'multiple':
      return task.correct
    case 'true_false':
      return task.correct
    case 'short_text':
      return task.accepted[0]
    case 'number': {
      const within = task.tolerance === '0' ? task.value : `${task.value} ± ${task.tolerance}`
      return `${within} ${task.units[0] ?? ''}`.trim()
    }
    case 'free_text':
      return undefined
    case 'hotspot':
      return task.correct
    case 'ordering':
      return task.correct
    case 'matching':
      return Object.fromEntries(task.prompts.map((prompt) => [prompt.id, prompt.match]))
    case 'cloze':
      return Object.fromEntries(task.gaps.map((gap) => [gap.id, gap.accepted[0] ?? '']))
  }
}

const shownValue = (raw: unknown): Value | undefined => (v.is(value, raw) ? raw : undefined)

/** Die Rückmeldung zu einer bewerteten Aufgabe: Antwort, und mit Freigabe Lösung, Erklärung und Beleg. */
function feedbackOf(
  scored: { taskId: string; status: Feedback['status']; score: number; possible: number },
  answers: Readonly<Record<string, unknown>>,
  reveal: { task?: QuizTask | undefined; item?: QuizItem | undefined } | undefined
): Feedback {
  const answer = shownValue(answerOf(answers, scored.taskId))
  const solution = reveal?.task && solutionOf(reveal.task)
  const { explanation, evidence } = reveal?.item ?? {}
  return {
    ...scored,
    ...(answer !== undefined && { answer }),
    ...(solution !== undefined && { solution }),
    ...(explanation !== undefined && { explanation }),
    ...(evidence !== undefined && { evidence })
  }
}

function summaryOf(attempt: FinishedAttempt): Summary {
  const { score } = attempt
  return {
    attemptId: attempt.attemptId,
    mode: attempt.mode,
    ...(attempt.retryOf !== undefined && { retryOf: attempt.retryOf }),
    state: score.state,
    ...(score.state !== 'no_scorable_tasks' && { score: score.score, possible: score.possible }),
    ...(score.state === 'final' && { verdict: score.verdict })
  }
}

interface Sources {
  quiz: Quiz
  task: (id: string) => QuizTask | undefined
  item: (id: string) => QuizItem | undefined
}

function attemptView(
  sources: Sources,
  attempt: NonNullable<QuizRunState['attempt']>
): NonNullable<QuizRunView['attempt']> {
  const { quiz, task, item } = sources
  const mode = attempt.mode ?? 'test'
  const order = activeTasks(quiz, attempt)
  const checked = new Set(attempt.checked)
  const hints = new Set(attempt.hints)
  const scored = mode === 'learn' && checked.size > 0 ? scoreAttempt(quiz, attempt) : undefined
  const scores = scored && !('reason' in scored) && scored.state !== 'no_scorable_tasks' ? scored.tasks : []
  const done = (id: string) => {
    const known = task(id)
    return mode === 'learn'
      ? checked.has(id)
      : known !== undefined && !isEmptyAnswer(known, answerOf(attempt.answers, id))
  }
  const at = attempt.at !== undefined && order.includes(attempt.at) ? attempt.at : order[0]
  return {
    attemptId: attempt.attemptId,
    mode,
    ...(attempt.retryOf !== undefined && { retryOf: attempt.retryOf }),
    order,
    ...(at !== undefined && { at }),
    review: attempt.review === true,
    marks: (attempt.marks ?? []).filter((id) => order.includes(id)),
    missing: order.filter((id) => !done(id)),
    tasks: order.map((id) => {
      const answer = shownValue(answerOf(attempt.answers, id))
      const hint = mode === 'learn' && hints.has(id) ? item(id)?.hint : undefined
      const result = checked.has(id) ? scores.find((each) => each.taskId === id) : undefined
      const feedback = result && feedbackOf(result, attempt.answers, { task: task(id), item: item(id) })
      return {
        taskId: id,
        ...(answer !== undefined && { answer }),
        ...(hint !== undefined && { hint }),
        ...(feedback && { feedback })
      }
    })
  }
}

function resultView(sources: Sources, attempt: FinishedAttempt): NonNullable<QuizRunView['result']> {
  const { quiz, task, item } = sources
  const sameKey = attempt.quizVersion === quiz.version && attempt.keyFingerprint === quizKeyFingerprint(quiz)
  const { score } = attempt
  const tasks = score.state === 'no_scorable_tasks' ? [] : score.tasks
  return {
    ...summaryOf(attempt),
    ...(score.state === 'provisional' && { pending: score.pending }),
    failed: failedTasks(attempt),
    tasks: tasks.map((scored) =>
      feedbackOf(
        scored,
        attempt.answers,
        sameKey ? { task: task(scored.taskId), item: item(scored.taskId) } : undefined
      )
    )
  }
}

/** Die Ansicht des Laufs zu Inhalt, Modell und gespeichertem Stand. */
export function quizRunView(content: QuizContent, quiz: Quiz, state: QuizRunState): QuizRunView {
  const tasks = new Map(quiz.tasks.map((each) => [each.id, each]))
  const items = new Map(content.items.map((each) => [each.id, each]))
  const sources: Sources = { quiz, task: (id) => tasks.get(id), item: (id) => items.get(id) }
  const history = historyOf(state).map(summaryOf)
  const attempt = currentAttempt(quiz, state)
  if (attempt) {
    const view = attemptView(sources, attempt)
    return { stage: view.review ? 'review' : 'task', history, attempt: view }
  }
  const shown = shownAttempt(state)
  return shown ? { stage: 'result', history, result: resultView(sources, shown) } : { stage: 'start', history }
}
