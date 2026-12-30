<script setup lang="ts">
/** Die Fragen der Agenten am Ende eines Chats (remote-control/431). */
import { computed, nextTick, ref, toRef, useTemplateRef, watch } from 'vue'
import type { RemoteView } from '../../../../../shared/remote'
import type { RemoteQuestion } from '../../../../../shared/remote/question'
import { useMessages } from '../../../composables/use-i18n'
import { subjectOf } from '../../chat/question-subject'
import { questionKey, useAgentQuestions, versionKey } from '../../composables/use-agent-questions'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import AgentQuestion from './AgentQuestion.vue'

const props = defineProps<{
  session: string
  view: RemoteView | undefined
  locked: boolean
  /** Der Chat zeigt den Stand des Rechners; vorher antwortet niemand. */
  fresh: boolean
}>()
const emit = defineEmits<{ answered: [] }>()
const { drafts, draftOf } = usePhone().sessions
const { shown, renew, close } = useAgentQuestions(
  toRef(() => props.view),
  draftOf
)
const t = useRemoteText()
const messages = useMessages()
const place = useTemplateRef<HTMLElement>('place')
const standOf = ({ id, version, state }: RemoteQuestion): string => `${id} ${version} ${state}`
/**
 * Ändert eine Frage ihren Stand, rücken die Karten unter dem Finger: Dann nimmt keine einen Tipper an, der einer anderen
 * galt. Auch wenn erst der Rechner den neuen Stand nennt, denn dann rollt der Verlauf zur nächsten.
 */
const moved = computed(() => [...shown.value, ...(props.view?.questions ?? [])].map(standOf).join('\n'))
/** Einmal vorgelesen, sobald eine Frage nicht mehr offen ist. */
const said = ref('')
watch(shown, (now, before) => {
  const over = now.find(
    ({ id, state }) => state !== 'open' && before.some((one) => one.id === id && one.state === 'open')
  )
  if (over && over.state !== 'open')
    said.value = `${t.value.questions.state[over.state]}: ${subjectOf(over, messages.value)}`
})
function write({ id, version }: RemoteQuestion, text: string): void {
  if (text) {
    drafts.set(questionKey(id), text)
    drafts.set(versionKey(id), String(version))
  } else {
    drafts.delete(questionKey(id))
    drafts.delete(versionKey(id))
  }
}
function answered(question: RemoteQuestion): void {
  renew(question)
  emit('answered')
}
/** Mit der Karte verschwindet ihr Knopf: Der Fokus geht auf die nächste, sonst auf den Verlauf. */
async function leave(id: string): Promise<void> {
  const log = place.value?.closest<HTMLElement>('[role=log]')
  close(id)
  await nextTick()
  const next = place.value?.querySelector<HTMLElement>('[data-question]') ?? log
  if (document.activeElement === document.body) next?.focus({ preventScroll: true })
}
</script>

<template>
  <div ref="place">
    <span class="visually-hidden" role="status">{{ said }}</span>
    <AgentQuestion
      v-for="question in shown"
      :key="question.id"
      :session="session"
      :question="question"
      :permitted="!!view?.control"
      :locked="locked || !fresh"
      :moved="moved"
      :own="draftOf(questionKey(question.id))"
      :own-for="Number(draftOf(versionKey(question.id)))"
      @update:own="write(question, $event)"
      @keep="write(question, draftOf(questionKey(question.id)))"
      @renew="answered"
      @close="leave(question.id)"
    />
  </div>
</template>
