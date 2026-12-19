/**
 * Der Lauf eines Quiz im App-Rahmen (agent-driven-interactions/28): Er wendet die Aktionen des Nutzers an
 * (`quiz-run.ts`), hält den Stand je Frage und schreibt ihn gedrosselt in die Ansicht des Controllers (Q33), damit
 * ein Versuch einen Wechsel der Frage und einen Neustart übersteht. Nichts davon geht an den Agenten: Ein Quiz ist
 * informativ, es gibt weder Ereignis noch Zustellauftrag; Teilen folgt mit 29.
 *
 * Geübt wird nur an einer veröffentlichten Fassung (`published`); eine abgelaufene oder geschlossene Frage zeigt
 * ihren letzten Stand weiter, nimmt aber keine Aktion mehr an.
 */
import * as v from 'valibot'
import { EMPTY_VIEW, type CheckpointView } from '../../shared/interactions/checkpoint'
import type { InteractionId } from '../../shared/interactions/ids'
import { finalReason, type Interaction } from '../../shared/interactions/interaction'
import { quizContentSchema, quizModelOf } from '../../shared/interactions/quick/quiz-content'
import { applyQuizAction, type QuizAction, type QuizRunState } from '../../shared/interactions/quiz-run'
import { quizRunView, type QuizRunView } from '../../shared/interactions/quiz-run-view'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import type { StoredController } from '../interaction-mcp'
import { createViewWrites } from './view-writes'

type Controller = Pick<StoredController, 'viewOf' | 'keepView'>

/** Inhalt und Modell, wenn die Interaktion ein Quiz ist. */
function quizOf(interaction: Interaction) {
  if (interaction.content.type !== 'quiz') return undefined
  const read = v.safeParse(quizContentSchema, interaction.content)
  const quiz = read.success ? quizModelOf(read.output) : undefined
  return read.success && quiz ? { content: read.output, quiz } : undefined
}

const runOf = (view: CheckpointView | undefined): QuizRunState => ({
  ...(view?.attempt && { attempt: view.attempt }),
  ...(view?.quiz && { quiz: view.quiz })
})

export function createQuizRuns(controller: Controller, now: () => number) {
  /** Der Stand je Frage, solange er noch nicht geschrieben ist oder seit diesem Lauf gilt. */
  const runs = new Map<InteractionId, QuizRunState>()
  const stateOf = (id: InteractionId): QuizRunState => runs.get(id) ?? runOf(controller.viewOf(id))

  /** Schreibt den Stand zur übrigen Ansicht; scheitert der Speicher, bleibt er für diesen Lauf im Rahmen. */
  function write(id: InteractionId): void {
    const run = runs.get(id)
    if (!run) return
    const { attempt: _attempt, quiz: _quiz, ...rest } = controller.viewOf(id) ?? EMPTY_VIEW
    controller.keepView(id, { ...rest, ...run })
  }
  const writes = createViewWrites(write)

  /** Was der Rahmen vom Lauf zeigt; `undefined`, wenn die Interaktion kein Quiz ist. */
  function viewOf(interaction: Interaction): QuizRunView | undefined {
    const read = quizOf(interaction)
    return read && quizRunView(read.content, read.quiz, stateOf(interaction.id))
  }

  /** Wendet eine Aktion an der gezeigten Fassung an; danach steht der Stand sofort im Rahmen. */
  function act(interaction: Interaction, action: QuizAction): Refusal | undefined {
    const read = quizOf(interaction)
    if (!read) return refuse('unsupported', '/interactionId')
    const final = finalReason(interaction, now())
    if (final) return final
    if (interaction.state !== 'published') return refuse('closed')
    const hinted = (id: string) => read.content.items.some((item) => item.id === id && item.hint !== undefined)
    const next = applyQuizAction(read.quiz, stateOf(interaction.id), action, hinted)
    if ('reason' in next) return next
    runs.set(interaction.id, next.run)
    // Eine Abgabe oder ein neuer Versuch geht sofort in den Speicher, Eingaben gedrosselt.
    writes.changed(interaction.id)
    if (action.type !== 'answer') writes.flush(interaction.id)
    return undefined
  }

  return { viewOf, act, flush: writes.flush, dispose: writes.dispose }
}
