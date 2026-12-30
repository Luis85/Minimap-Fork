<script setup lang="ts">
/** Die Fragen der Agenten am Ende eines Chats (remote-control/431). */
import { toRef } from 'vue'
import type { RemoteView } from '../../../../../shared/remote'
import type { RemoteQuestion } from '../../../../../shared/remote/question'
import { questionKey, useAgentQuestions } from '../../composables/use-agent-questions'
import { usePhone } from '../../composables/use-phone'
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
function write(id: string, text: string): void {
  if (text) drafts.set(questionKey(id), text)
  else drafts.delete(questionKey(id))
}
function answered(question: RemoteQuestion): void {
  renew(question)
  emit('answered')
}
</script>

<template>
  <AgentQuestion
    v-for="question in shown"
    :key="question.id"
    :session="session"
    :question="question"
    :permitted="!!view?.control"
    :locked="locked || !fresh"
    :own="draftOf(questionKey(question.id))"
    @update:own="write(question.id, $event)"
    @renew="answered"
    @close="close(question.id)"
  />
</template>
