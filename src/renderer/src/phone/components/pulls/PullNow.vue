<script setup lang="ts">
/**
 * Nach der Beschreibung eines Pull Requests das Ausführliche zu dem, was oben in den Details kurz steht (532): der Autopilot
 * mit seiner Frage und dein nächster Schritt (320).
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { RemoteRequest } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import type { PullWait } from '../../pulls/pull-words'
import HandoverState from '../ui/HandoverState.vue'
import PullNeed from './PullNeed.vue'
import RequestCard from '../chat/RequestCard.vue'

const props = defineProps<{
  pull: RemotePull
  /** Ob dieses Gerät übergeben und zurücknehmen darf. */
  allowed: boolean
  locked: boolean
  /** Die Frage des Autopiloten. */
  question: Pick<RemoteRequest, 'kind' | 'subject' | 'choices'> | undefined
  /** Ob jemand hier einen Auftrag bekäme und das Eingabefeld ihn gerade annimmt. */
  solve: 'ready' | 'waits' | undefined
  waits: PullWait | undefined
}>()
defineEmits<{ hand: [move: 'take-back' | 'resume']; solve: [] }>()
const t = useRemoteText()
/** Fertig bis auf deinen Schritt bei der Plattform. */
const closing = computed(() => {
  if (props.waits !== 'review' && props.waits !== 'merge') return undefined
  const { row, acceptAt, openAt } = t.value.pulls
  const words = props.waits === 'merge' ? acceptAt : openAt
  return { text: row.waits[props.waits], word: words[props.pull.platform ?? 'github'] }
})
const needed = computed(
  () => !!props.pull.handover || !!props.question || !!closing.value || props.waits === 'conflict'
)
/** Die gewählte Antwort auf die Frage. */
const picked = defineModel<string>('picked', { required: true })
</script>

<template>
  <section v-if="needed" class="mt-5" :aria-label="t.pulls.next">
    <div v-if="pull.handover" class="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <HandoverState
        :state="pull.handover"
        :allowed="allowed"
        :locked="locked"
        @back="$emit('hand', 'take-back')"
        @resume="$emit('hand', 'resume')"
      />
    </div>
    <RequestCard v-if="question" v-model="picked" :request="question" />
    <PullNeed v-if="waits === 'conflict'" :text="t.pulls.row.waits.conflict">
      <UButton v-if="solve" block :disabled="solve === 'waits'" @click="$emit('solve')">{{
        t.pulls.suggestFix
      }}</UButton>
    </PullNeed>
    <PullNeed v-else-if="closing" :text="closing.text" ready>
      <!-- Übernehmen geht am Handy noch nicht (322). -->
      <UButton v-if="pull.url" block class="no-underline" :href="pull.url" external rel="noreferrer">{{
        closing.word
      }}</UButton>
    </PullNeed>
  </section>
</template>
