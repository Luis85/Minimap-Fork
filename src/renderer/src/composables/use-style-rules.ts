/**
 * Die Übergabe der Designregeln einer beantworteten Stilauswahl im App-Rahmen (agent-driven-interactions/48): „Übergabe
 * prüfen“ holt die Vorschau für das gewählte Ziel vom Hauptprozess, „Abbrechen“ verwirft sie ohne Anfrage,
 * „Übergeben“ schreibt nur gegen den gezeigten Stand. Hat sich die Datei dazwischen geändert, steht das als Wort da
 * und die Vorschau zeigt den neuen Stand; nichts wurde geschrieben. Wie `use-grilling-adoption.ts` (Ticket 16).
 */
import { ref, shallowRef } from 'vue'
import type { InteractionRefusalReason } from '../../../shared/contract/interactions'
import { interactionIdFrom } from '../../../shared/interactions/ids'
import type { FrameItem } from '../../../shared/interactions/frame'
import type { StyleRulesPreview, StyleRuleTarget } from '../../../shared/interactions/quick/style-rules'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'

/** Wo die Übergabe steht: nichts gezeigt, Vorschau wird gelesen, Vorschau offen, wird geschrieben, übergeben. */
export type RulesPhase = 'idle' | 'loading' | 'review' | 'writing' | 'done'

/** Ein Problem der Übergabe: ein Grund des Vertrags oder eine geänderte Datei. */
export type RulesProblem = InteractionRefusalReason | 'changed'

export function useStyleRules(item: () => FrameItem) {
  const phase = ref<RulesPhase>('idle')
  const preview = shallowRef<StyleRulesPreview>()
  const problem = ref<RulesProblem>()
  /** Ob geschrieben wurde; `false`: Der Abschnitt stand schon so da. */
  const written = ref<boolean>()

  const targetOf = (target: StyleRuleTarget) => {
    const interactionId = interactionIdFrom(item().interactionId)
    return interactionId && { interactionId, version: item().version, target }
  }

  /** Liest die Vorschau; ein Grund bleibt als Problem stehen, `keep` behält ein schon gezeigtes. */
  async function review(target: StyleRuleTarget, keep = false): Promise<void> {
    const input = targetOf(target)
    if (!input) return
    phase.value = 'loading'
    if (!keep) problem.value = undefined
    try {
      const result = await api.styleRules.preview(input)
      if ('reason' in result) {
        problem.value = result.reason
        preview.value = undefined
        phase.value = 'idle'
        return
      }
      preview.value = result
      written.value = undefined
      phase.value = result.adopted ? 'done' : 'review'
    } catch (error) {
      reportError('Designregeln: Vorschau', error)
      problem.value = 'unavailable'
      phase.value = 'idle'
    }
  }

  function cancel(): void {
    preview.value = undefined
    problem.value = undefined
    phase.value = 'idle'
  }

  async function confirm(): Promise<void> {
    const shown = preview.value
    const input = shown && targetOf(shown.target)
    if (!shown || !input || phase.value !== 'review') return
    phase.value = 'writing'
    try {
      const result = await api.styleRules.handOver({ ...input, fileVersion: shown.fileVersion, confirmed: true })
      if (!('reason' in result)) {
        written.value = result.written
        problem.value = undefined
        phase.value = 'done'
        return
      }
      if (result.reason !== 'conflict' || shown.target === 'studio') {
        problem.value = result.reason
        phase.value = 'review'
        return
      }
      problem.value = 'changed'
      await review(shown.target, true)
    } catch (error) {
      reportError('Designregeln: Übergabe', error)
      problem.value = 'unavailable'
      phase.value = 'review'
    }
  }

  return { phase, preview, problem, written, review, cancel, confirm }
}
