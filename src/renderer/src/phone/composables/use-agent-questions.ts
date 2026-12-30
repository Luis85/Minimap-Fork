/**
 * Welche Fragen der Agenten ein Chat zeigt (remote-control/431): alle offenen, und die hier offen standen und inzwischen
 * beantwortet sind, bis der Nutzer sie schließt; dazu jede, deren Antwort der Agent noch nicht hat (432). So verschwindet kein angefangener Text, wenn ein anderes Gerät antwortet.
 */
import { computed, shallowReactive, watch, type Ref } from 'vue'
import type { RemoteView } from '../../../../shared/remote'
import type { RemoteQuestion } from '../../../../shared/remote/question'

/** Unter diesem Namen liegt der angefangene Text bei den übrigen Entwürfen dieses Geräts. */
export const questionKey = (id: string): string => `${id} question`

/** Zu welcher Fassung der Text geschrieben ist; ohne Eintrag ist es unbekannt. */
export const versionKey = (id: string): string => `${questionKey(id)} version`

export function useAgentQuestions(view: Readonly<Ref<RemoteView | undefined>>, draftOf: (key: string) => string) {
  const kept = shallowReactive(new Map<string, RemoteQuestion>())
  const closed = new Set<string>()
  /** Eine beantwortete, die hier niemand offen sah und zu der es doch etwas zu sagen gibt. */
  const matters = ({ id, hold }: RemoteQuestion): boolean => !closed.has(id) && (!!hold || !!draftOf(questionKey(id)))
  watch(
    () => view.value?.questions ?? [],
    (now) => {
      for (const question of now)
        if (question.state === 'open' || kept.has(question.id) || matters(question)) kept.set(question.id, question)
      // Der Rechner nennt sie nicht mehr: Sie nimmt nichts an, ihr Text bleibt.
      for (const [id, question] of kept)
        if (question.state === 'open' && !now.some((one) => one.id === id))
          kept.set(id, { ...question, state: 'closed' })
    },
    { immediate: true }
  )
  return {
    shown: computed(() => [...kept.values()]),
    /** Der Rechner nannte den neuen Stand einer Frage. */
    renew: (question: RemoteQuestion): void => void kept.set(question.id, question),
    close(id: string): void {
      closed.add(id)
      kept.delete(id)
    }
  }
}
