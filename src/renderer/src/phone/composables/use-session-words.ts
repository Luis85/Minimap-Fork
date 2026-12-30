/** Was der Kopf einer Session über ihren Stand sagt, und was dazu vorgelesen wird. */
import { computed, type Ref } from 'vue'
import type { RemoteHistory, RemoteView } from '../../../../shared/remote'
import type { RemoteQuestion } from '../../../../shared/remote/question'
import { questionParts } from '../../../../shared/sessions/native-question'
import { answeredWords, askWords, heldWords, type Given } from '../chat/ask-words'
import { useMessages } from '../../composables/use-i18n'
import { subjectOf } from '../chat/question-subject'
import { sessionStatusWord } from '../../sessions/status'
import type { useAsked } from './use-asked'
import { useRemoteText } from './use-remote-text'
import { useSpokenAnswer } from './use-spoken-answer'

interface Told extends Pick<ReturnType<typeof useAsked>, 'request'> {
  view: Readonly<Ref<RemoteView | undefined>>
  history: Readonly<Ref<RemoteHistory | undefined>>
  status: Readonly<Ref<RemoteView['status']>>
  /** Die offene Frage eines Agenten in eigener Ansicht (431). */
  asked: Readonly<Ref<RemoteQuestion | undefined>>
  /** Die eben angenommene Antwort auf eine Anfrage. */
  told: Readonly<Ref<Given | undefined>>
  /** Der Entwurf der Idee hat keine offene Frage mehr. */
  complete: Readonly<Ref<boolean>>
}

export function useSessionWords({ view, history, status, complete, request, asked, told }: Told) {
  const t = useRemoteText()
  const messages = useMessages()
  const word = computed(() =>
    complete.value && status.value === 'free' ? t.value.idea.complete : sessionStatusWord(status.value)
  )
  const heading = computed(() => {
    const left = view.value?.draft?.open.length
    return left ? t.value.idea.left(left) : undefined
  })
  /** Vorgelesen, sobald sie dasteht, auch wenn der Fokus woanders ist. */
  const question = computed(() => {
    const now = request.value
    if (!now) return asked.value && subjectOf(asked.value, messages.value)
    if (now.kind === 'question') return questionParts(now).question
    const held = heldWords(now, t.value.held)
    return [askWords(now, t.value.approval).sentence, now.subject, ...(held ? [held] : [])].join(' ')
  })
  const result = computed(() => told.value && answeredWords(told.value, t.value.approval))
  /** Was eben erlaubt oder abgelehnt wurde; steht schon die nächste Anfrage da, geht sie vor. */
  const verdict = computed(() => (request.value ? undefined : result.value))
  const finished = useSpokenAnswer(status, history)
  /** Einmal vorgelesen: das Ergebnis einer Freigabe oder die fertige Antwort. */
  const spoken = computed(() => result.value ?? finished.value)
  return { word, heading, question, verdict, spoken }
}
