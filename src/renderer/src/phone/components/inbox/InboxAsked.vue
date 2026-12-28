<script setup lang="ts">
/** Was ein Agent wissen will: das Wort dazu, seine Angaben und die Möglichkeiten, zur Wahl oder nur zum Lesen. */
import { computed } from 'vue'
import type { RemoteInboxChat } from '../../../../../shared/remote/inbox'
import { useRemoteText } from '../../composables/use-remote-text'
import { chatLooks } from '../../state-looks'
import ChoiceRows from '../chat/ChoiceRows.vue'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{
  asks: NonNullable<RemoteInboxChat['messages'][number]['asks']>
  answers: boolean
  locked: boolean
}>()
/** Die gewählte Möglichkeit: ihre Stelle, leer ohne. */
const option = defineModel<string>({ required: true })
const t = useRemoteText()
const word = computed(() => (props.asks.decision ? t.value.inbox.asks.decision : t.value.inbox.asks.question))
const facts = computed(() => {
  const words = t.value.inbox
  return [
    { name: words.recommendation, text: props.asks.recommendation },
    { name: words.reason, text: props.asks.reason },
    { name: words.impact, text: props.asks.impact }
  ].filter(({ text }) => text)
})
const choices = computed(() => props.asks.options.map((label, index) => ({ value: String(index), label })))
</script>

<template>
  <div class="mt-3" data-slot="asked">
    <StateWord :look="chatLooks['needs-you']" :text="word" />
    <dl v-if="facts.length" class="m-0 mt-2 grid gap-2 text-sm">
      <div v-for="fact in facts" :key="fact.name">
        <dt class="text-muted">{{ fact.name }}</dt>
        <dd class="m-0 wrap-anywhere">{{ fact.text }}</dd>
      </div>
    </dl>
    <ChoiceRows v-if="choices.length && answers" v-model="option" :label="word" :choices="choices" :disabled="locked" />
    <ul v-else-if="choices.length" class="m-0 mt-2 pl-5">
      <li v-for="choice in choices" :key="choice.value" class="wrap-anywhere">{{ choice.label }}</li>
    </ul>
  </div>
</template>
