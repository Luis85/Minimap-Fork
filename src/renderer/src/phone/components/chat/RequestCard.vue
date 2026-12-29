<script setup lang="ts">
/** Eine Frage des Agenten im Verlauf. Das Feld für eine eigene Antwort steht am unteren Rand (`DecisionDock`). */
import { computed } from 'vue'
import type { RemoteRequest } from '../../../../../shared/remote'
import { questionParts } from '../../../../../shared/sessions/native-question'
import { useRemoteText } from '../../composables/use-remote-text'
import AskCard from './AskCard.vue'
import ChoiceRows from './ChoiceRows.vue'

const props = defineProps<{
  request: Pick<RemoteRequest, 'subject' | 'choices'>
  /** Statt „Frage“, etwa wie viele noch folgen. */
  heading?: string | undefined
  /** So viele Anfragen warten dahinter. */
  more?: number
}>()
/** Die gewählte Antwort. */
const answer = defineModel<string>({ required: true })
const t = useRemoteText()
const question = computed(() => questionParts(props.request))
</script>

<template>
  <AskCard class="request" :label="t.question">
    <template #title
      >{{ heading ?? t.question }}<template v-if="more"> · {{ t.approval.more(more) }}</template></template
    >
    <p class="subject">{{ question.question }}</p>
    <ChoiceRows
      v-if="question.choices.length"
      v-model="answer"
      :label="question.question"
      :choices="question.choices"
    />
  </AskCard>
</template>

<style scoped>
.subject {
  margin: 4px 0 0;
  font-size: var(--text-l);
  font-weight: 650;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
