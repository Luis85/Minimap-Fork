import { computed, type Ref } from 'vue'
import type { SessionId } from '../../../shared/brands'
import { openRequests, type NativeSnapshot } from '../../../shared/sessions/native-session'
import type { Draft } from '../stores/native-chat'
import { useWorkContextSessionsStore } from '../stores/work-context-sessions'
import { composerTexts } from '../sessions/native-composer'
import { useMessages } from './use-i18n'

/** Was das Eingabefeld von seiner Session weiß. */
interface Composing {
  sessionId: SessionId
  snapshot: NativeSnapshot | undefined
  /** Die Session ist noch nicht bereit. */
  waits?: boolean
}

/** Beschriftungen des Composers: Senden, Hinzufügen, Platzhalter und die Titel von Feld und Senden-Knopf. */
export function useNativeComposerTexts(props: Composing, draft: Draft, skills: Ref<boolean>) {
  const messages = useMessages()
  const contexts = useWorkContextSessionsStore()
  const t = computed(() => messages.value.nativeReferences)
  const labels = computed(() => messages.value.nativeMail)
  /** Senden, Hinzufügen und Platzhalter, je nach Plan-Modus und Skills. */
  const texts = computed(() => composerTexts({ planning: !!draft.planning, skills: skills.value }, messages.value))
  // Mit unverändertem Anhang bestätigt der erste Auftrag den Grundkontext (M15, Ticket 58); eine Mail zeigt die Vorschau.
  const sendLabel = computed(() => {
    if (draft.mail) return labels.value.preview
    return !draft.planning && contexts.attachedFor(props.sessionId)
      ? messages.value.workContextSessions.sendWithContext
      : texts.value.send
  })
  const sendTitle = computed(() => (draft.mail ? labels.value.review : sendLabel.value + ' · ' + t.value.keys))
  /** Der Senden-Knopf. Er ist hervorgehoben, solange keine Rückfrage offen ist, und mit einer Mail immer. */
  const send = computed(() => ({
    title: props.waits ? messages.value.nativeChat.loading : sendTitle.value,
    class: { primary: !props.snapshot || !openRequests(props.snapshot).length || draft.mail, preview: !!draft.mail },
    'aria-busy': props.waits || undefined
  }))
  const inputTitle = computed(() => (draft.mail ? labels.value.review : t.value.keys))
  return { messages, t, labels, texts, sendLabel, send, inputTitle }
}
