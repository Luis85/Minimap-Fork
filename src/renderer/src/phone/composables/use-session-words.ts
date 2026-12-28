/** Was der Kopf einer Session über ihren Stand sagt, und was dazu vorgelesen wird. */
import { computed, type Ref } from 'vue'
import type { RemoteView } from '../../../../shared/remote'
import { questionParts } from '../../../../shared/sessions/native-question'
import { askWords, heldWords } from '../chat/ask-words'
import { sessionStatusWord } from '../../sessions/status'
import type { useAsked } from './use-asked'
import { useRemoteText } from './use-remote-text'

interface Told extends Pick<ReturnType<typeof useAsked>, 'request' | 'answered'> {
  view: Readonly<Ref<RemoteView | undefined>>
  status: Readonly<Ref<RemoteView['status']>>
  /** Der Entwurf der Idee hat keine offene Frage mehr. */
  complete: Readonly<Ref<boolean>>
}

export function useSessionWords({ view, status, complete, request, answered }: Told) {
  const t = useRemoteText()
  const word = computed(() =>
    complete.value && status.value === 'free' ? t.value.idea.complete : sessionStatusWord(status.value)
  )
  const heading = computed(() => {
    const left = view.value?.draft?.open.length
    return left ? t.value.idea.left(left) : undefined
  })
  /** Vorgelesen, sobald sie dasteht, auch wenn der Fokus woanders ist. */
  const question = computed(() => {
    const asked = request.value
    if (!asked || answered.value) return undefined
    if (asked.kind === 'question') return questionParts(asked).question
    const held = heldWords(asked, t.value.held)
    return [askWords(asked, t.value.approval).sentence, asked.subject, ...(held ? [held] : [])].join(' ')
  })
  return { word, heading, question }
}
