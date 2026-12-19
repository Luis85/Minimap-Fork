/**
 * Die lokale Auswahl je Frage im App-Rahmen (Q33, agent-driven-interactions/04, 11): die eine Option einer
 * Custom-Seite oder von choice, die Werte je Blatt eines Compose-Baums. Sie geht nie an den Agenten, bis der
 * Nutzer sendet; nach einem Neustart steht sie nur in der gemerkten Ansicht des Controllers.
 */
import { sameJson } from '../../shared/interactions/canonical-json'
import type { CheckpointView } from '../../shared/interactions/checkpoint'
import { draftOfView, type LocalDraft } from '../../shared/interactions/frame'
import { frameQuestionOf, type FrameQuestion, type FrameSelection } from '../../shared/interactions/frame-question'
import { applyGrillingOp, EMPTY_ROUND } from '../../shared/interactions/quick/grilling-round'
import type { InteractionId } from '../../shared/interactions/ids'
import { isDue, type Interaction } from '../../shared/interactions/interaction'

export function createLocalDrafts(viewOf: (id: InteractionId) => CheckpointView | undefined, now: () => number) {
  const drafts = new Map<InteractionId, LocalDraft>()

  /** Die Auswahl im Rahmen, sonst die aus dem Speicher. */
  const stored = (id: InteractionId, questionId: string): LocalDraft | undefined =>
    drafts.get(id) ?? draftOfView(viewOf(id), questionId)

  /** Die Auswahl der gezeigten Fassung; eine beantwortete, geschlossene oder fällige Frage hat keine mehr. */
  function current(interaction: Interaction): LocalDraft | undefined {
    if (interaction.state !== 'pending' || isDue(interaction, now())) return undefined
    const question = frameQuestionOf(interaction)?.question
    const draft = question ? stored(interaction.id, question.id) : drafts.get(interaction.id)
    return draft?.version === interaction.version ? draft : undefined
  }

  /** Setzt die Auswahl; `false`, wenn sie schon so stand (dieselbe Auswahl noch einmal meldet nichts). */
  function set(id: InteractionId, questionId: string, next: LocalDraft): boolean {
    const before = stored(id, questionId)
    if (before && sameJson(before, next)) return false
    drafts.set(id, next)
    return true
  }

  /**
   * Eine Auswahl im Baustein: die Option, ein ganzer Entwurf, oder bei Compose der Wert eines Blatts zu den übrigen Werten derselben
   * Fassung. Geprüft ist sie vorher (`selectable`).
   */
  function choose(id: InteractionId, questionId: string, choice: FrameSelection, shown?: FrameQuestion): boolean {
    // Ein Schritt der Fragerunde (Ticket 15) ändert ihren Entwurf; ein unpassender Schritt ändert nichts.
    if ('grilling' in choice) {
      const before = stored(id, questionId)
      const round = before?.version === choice.version ? before.round : undefined
      const next = shown?.grilling && applyGrillingOp(shown.grilling, round ?? EMPTY_ROUND, choice.grilling)
      return next ? set(id, questionId, { version: choice.version, round: next }) : false
    }
    if ('optionId' in choice) return set(id, questionId, { version: choice.version, optionId: choice.optionId })
    // Ein ganzer Entwurf (Stilauswahl, Ticket 47) ersetzt die Werte der Fassung auf einmal.
    if ('values' in choice) return set(id, questionId, { version: choice.version, values: choice.values })
    const before = stored(id, questionId)
    const kept = before?.version === choice.version ? before.values : undefined
    return set(id, questionId, { version: choice.version, values: { ...kept, [choice.leafId]: choice.value } })
  }

  /** Eine neue Fassung: Die Auswahl der alten gilt nicht mehr. */
  function settle(id: InteractionId, version: number): void {
    const draft = drafts.get(id)
    if (draft && draft.version !== version) drafts.delete(id)
  }

  return { stored, current, set, choose, settle }
}
