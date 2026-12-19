/**
 * Der Schalter „Autopilot“ an Feature und Epic (workflow-board/62, Q116):
 * setzt oder entfernt `autopilot: true` in der `spec.md` der Features. Bis der
 * Dateiwächter den neuen Stand bringt, zeigt der Schalter den Wert, der gerade
 * geschrieben wird; scheitert das Schreiben, gilt wieder der gespeicherte.
 */
import { shallowReactive, watch } from 'vue'
import type { Feature, FeatureAutopilotResult } from '../../../shared/workflow/model'
import { epicAutopilot, epicFeatureIds } from '../../../shared/workflow/feature-autopilot'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { errorText } from '../errors/readable-error'
import { editEffect } from '../workflow/feature-dialogs'

/** `ok`: geschrieben (oder nichts zu tun); sonst der Text des Hinweises. */
type AutopilotSwitched = { ok: true } | { ok: false; message: string }

interface Deps {
  features: () => readonly Feature[]
}

export function autopilotActions({ features }: Deps) {
  /** Der Wert, der für ein Feature gerade geschrieben wird oder eben geschrieben wurde. */
  const pending = shallowReactive(new Map<string, boolean>())
  /** Geschrieben, aber der Dateiwächter brachte den Stand noch nicht: Der nächste Stand gilt. */
  const settled = new Set<string>()

  watch(features, (now) => {
    for (const [id, on] of pending) {
      const stored = now.find((one) => one.id === id)
      if (!stored || stored.autopilot === on || settled.has(id)) {
        pending.delete(id)
        settled.delete(id)
      }
    }
  })

  const isOn = (feature: Pick<Feature, 'id' | 'autopilot'>): boolean => pending.get(feature.id) ?? feature.autopilot

  /** Wie viele Features des Epics an sind, von wie vielen (ohne eingestellte). */
  const epicCount = (epic: string): { on: number; of: number } => epicAutopilot(features(), epic, isOn)

  function failure(results: readonly FeatureAutopilotResult[]): string | undefined {
    const failed = results.filter(({ result }) => result.kind !== 'saved')
    if (!failed.length) return undefined
    // Scheitert eines, steht der Grund als Wort da; scheitern mehrere, ihre Namen.
    const effect = editEffect(failed[0]!.result)
    if (failed.length === 1 && effect.kind === 'writeFailed') return m().workflow.ticket.writeFailed(effect.message)
    if (failed.length === 1 && (effect.kind === 'gone' || effect.kind === 'outside'))
      return m().workflow.editFeature[effect.kind]
    const titleOf = (id: string): string => features().find((one) => one.id === id)?.title ?? id
    return m().workflow.epic.notSaved(failed.map(({ feature }) => titleOf(feature)))
  }

  /** Schaltet diese Features; eines, dessen Schreiben noch läuft, bleibt, wie es ist. */
  async function switchFeatures(ids: readonly string[], on: boolean): Promise<AutopilotSwitched> {
    const wanted = ids.filter((id) => !pending.has(id) || settled.has(id))
    if (!wanted.length) return { ok: true }
    for (const id of wanted) {
      settled.delete(id)
      pending.set(id, on)
    }
    try {
      const results = await api.workflow.setFeatureAutopilot({ autopilot: on, features: [...wanted] })
      for (const { feature, result } of results) {
        const stored = features().find((one) => one.id === feature)
        if (result.kind === 'saved' && stored && stored.autopilot !== on) settled.add(feature)
        else pending.delete(feature)
      }
      const message = failure(results)
      return message ? { ok: false, message } : { ok: true }
    } catch (error) {
      for (const id of wanted) pending.delete(id)
      return { ok: false, message: m().workflow.ticket.writeFailed(errorText(error)) }
    }
  }

  /** Alle Features des Epics an oder aus, ohne eingestellte. */
  const switchEpic = (epic: string, on: boolean): Promise<AutopilotSwitched> =>
    switchFeatures(epicFeatureIds(features(), epic), on)

  return { isOn, epicCount, switchFeatures, switchEpic }
}
