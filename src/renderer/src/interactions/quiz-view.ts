/**
 * Reine Hilfen für den Baustein `quiz` (agent-driven-interactions/28): Punkte in Hundertsteln als Text, Antworten
 * und Lösungen in Wörtern, Wege durch die aktiven Aufgaben und der Pflichtfehler einer Aufgabe. Was die Ansicht des
 * Laufs (`quiz-run-view.ts`) nicht enthält, weiß diese Datei nicht.
 */
import type { InteractionQuizMessages } from '../../../shared/i18n/de/interaction-quiz'
import type { QuizFrameTask } from '../../../shared/interactions/quick/quiz'
import type { QuizRunView } from '../../../shared/interactions/quiz-run-view'
import { POINT_SCALE } from '../../../shared/interactions/quiz-scoring'

type RunAttempt = NonNullable<QuizRunView['attempt']>
export type QuizValue = string | boolean | string[]

/** Hundertstel als Punkte in der Sprache der Oberfläche: `250` ist „2,5“. */
export const pointsText = (hundredths: number, locale: string): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(hundredths / POINT_SCALE)

/** „3 von 4 Punkten“ oder das Wort für keine bewertbaren Aufgaben. */
export function scoreText(
  summary: { state: string; score?: number; possible?: number },
  words: InteractionQuizMessages,
  locale: string
): string {
  if (summary.score === undefined || summary.possible === undefined) return words.noScorable
  return words.ofPoints(pointsText(summary.score, locale), pointsText(summary.possible, locale))
}

/** Das Statuswort einer Auswertung: Bestanden, Nicht bestanden, Vorläufig oder keine bewertbaren Aufgaben. */
export function verdictText(
  summary: { state: string; verdict?: 'passed' | 'failed' | 'no_threshold' },
  words: InteractionQuizMessages
): string {
  if (summary.state === 'no_scorable_tasks') return words.noScorable
  if (summary.state === 'provisional') return words.provisional
  return summary.verdict ? words.verdict[summary.verdict] : words.provisional
}

/** Ein Wert (Antwort oder Lösung) in Wörtern: Optionen mit ihrer Beschriftung, Wahr/Falsch, Text. */
export function valueText(
  task: QuizFrameTask | undefined,
  value: QuizValue | undefined,
  words: InteractionQuizMessages
) {
  if (value === undefined || value === '') return words.noAnswer
  if (typeof value === 'boolean') return value ? words.yes : words.no
  if (typeof value === 'string') return value
  const label = (id: string) => task?.options?.find((option) => option.id === id)?.label ?? id
  return value.map(label).join(' · ')
}

/** Die Aufgaben vor und nach der gezeigten in der Folge der aktiven Aufgaben. */
export function neighbours(attempt: RunAttempt): { index: number; previous?: string; next?: string } {
  const index = attempt.at === undefined ? 0 : Math.max(0, attempt.order.indexOf(attempt.at))
  const previous = attempt.order[index - 1]
  const next = attempt.order[index + 1]
  return { index, ...(previous !== undefined && { previous }), ...(next !== undefined && { next }) }
}

/** Die Aufgabe eines Pflichtfehlers aus dem Pfad `/tasks/<Aufgabe>`; sonst keine. */
export const taskOfPath = (path: string | undefined): string | undefined =>
  path?.startsWith('/tasks/') ? path.slice('/tasks/'.length) : undefined

/** Der Lauf einer Aufgabe: Antwort, Hinweis und Rückmeldung, soweit freigegeben. */
export const runTask = (attempt: RunAttempt, taskId: string | undefined) =>
  attempt.tasks.find((task) => task.taskId === taskId)

/** Die Nummer eines Versuchs aus `try-<n>`, für „Versuch 2“; ohne Nummer die Stelle in der Liste. */
export function attemptNumber(attemptId: string, history: QuizRunView['history']): number {
  const own = /^try-(\d+)$/.exec(attemptId)?.[1]
  return own ? Number(own) : history.findIndex((entry) => entry.attemptId === attemptId) + 1
}
