/**
 * Inhaltstyp `quiz` (agent-driven-interactions/28; fuehrung.md, Quiz; vertrag.md, Erweiterung): Lernmodus und
 * Selbsttest mit lokaler Auswertung im App-Rahmen (Q89). Ein Quiz ist informativ: Üben, Prüfen und Wiederholen
 * erzeugen kein Ereignis, der Baustein hat keine Antwort. Teilen eines Versuchs (`quiz_result`) folgt mit 29.
 *
 * Der Rahmen bekommt die Aufgaben ohne Lösung (`QuizFrame`); Lösung, Erklärung und Beleg gibt erst der Lauf im
 * Hauptprozess nach der passenden Aktion frei (`quiz-run.ts`). Der lokale Schlüssel ist kein Sicherheitsmerkmal.
 */
import * as v from 'valibot'
import { filledText, localIdSchema } from '../ids'
import { breach } from '../reasons'
import { kindOf, quizContentProblem, quizContentSchema, QUIZ_TASK_KINDS, type QuizContent } from './quiz-content'
import { extendedFrameFields, extendedFrameOf } from './quiz-frame-kinds'
import type { QuickType } from './quick-type'

const frameTaskSchema = v.object({
  id: localIdSchema,
  kind: v.picklist(QUIZ_TASK_KINDS),
  question: filledText(2_000),
  /** Ganze Punkte der Aufgabe. */
  points: v.pipe(v.number(), v.safeInteger(), v.minValue(1)),
  options: v.exactOptional(v.array(v.object({ id: localIdSchema, label: filledText(200) }))),
  /** Erlaubte Einheiten einer Zahl; die erste steht am Feld. */
  units: v.exactOptional(v.array(filledText(20))),
  /** Ob es einen Hinweis gibt; sein Text kommt erst mit der Aktion „Hinweis“. */
  hint: v.boolean(),
  ...extendedFrameFields
})

/** Was der Rahmen zu einem Quiz zeigt: Lernziel, Grenze und die Aufgaben ohne Lösung. */
export const quizFrameSchema = v.object({
  goal: v.exactOptional(filledText(500)),
  passPercent: v.exactOptional(v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(100))),
  tasks: v.array(frameTaskSchema)
})

export type QuizFrame = v.InferOutput<typeof quizFrameSchema>
export type QuizFrameTask = QuizFrame['tasks'][number]

/** Die Aufgaben ohne Lösung, Erklärung, Beleg und Hinweistext. */
export function quizFrameOf(content: QuizContent): QuizFrame {
  return {
    ...(content.goal !== undefined && { goal: content.goal }),
    ...(content.passPercent !== undefined && { passPercent: content.passPercent }),
    tasks: content.items.map((item) => {
      const units = Array.isArray(item.units) ? item.units.filter((unit) => typeof unit === 'string') : undefined
      return {
        id: item.id,
        kind: kindOf(item) ?? 'free_text',
        question: item.question,
        points: item.points ?? 1,
        ...(item.options && { options: item.options.map(({ id, label }) => ({ id, label })) }),
        ...(units?.length && { units }),
        hint: item.hint !== undefined,
        ...extendedFrameOf(item)
      }
    })
  }
}

export const quizType: QuickType<'quiz', QuizContent> = {
  type: 'quiz',
  content: quizContentSchema,
  rules: quizContentProblem,
  title: (content) => content.title,
  // Ein Quiz hat keine Antwort an den Agenten; ein Ergebnis teilt erst 29 als `quiz_result`.
  checkAnswer: (_content, _payload, base) => breach(base, 'invalid_value'),
  fitsSchema: () => false,
  frame: (content) => ({ question: { id: 'quiz', text: content.title, options: [] }, quiz: quizFrameOf(content) }),
  answer: () => undefined
}
