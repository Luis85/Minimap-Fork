<script setup lang="ts">
/** Eine Nachricht der Unterhaltung als Karte: von wem und wann, der Text, und was ein Agent dazu wissen will. */
import { computed } from 'vue'
import type { RemoteInboxChat } from '../../../../../shared/remote/inbox'
import { useRemoteText } from '../../composables/use-remote-text'
import { chatLooks } from '../../state-looks'
import ChoiceRows from '../chat/ChoiceRows.vue'
import CopyAnswer from '../chat/CopyAnswer.vue'
import MessageText from '../chat/MessageText.vue'
import AgeWord from '../ui/AgeWord.vue'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{
  message: RemoteInboxChat['messages'][number]
  /** Sie ist als Nächstes dran, und dieses Gerät darf antworten: Ihre Möglichkeiten stehen zur Wahl. */
  answers: boolean
  locked: boolean
}>()
/** Die gewählte Möglichkeit: ihre Stelle, leer ohne. */
const option = defineModel<string>('option', { required: true })
const t = useRemoteText()
const word = computed(() => {
  const { asks } = props.message
  return asks && (asks.decision ? t.value.inbox.asks.decision : t.value.inbox.asks.question)
})
const facts = computed(() => {
  const { asks } = props.message
  if (!asks) return []
  const words = t.value.inbox
  return [
    { name: words.recommendation, text: asks.recommendation },
    { name: words.reason, text: asks.reason },
    { name: words.impact, text: asks.impact }
  ].filter(({ text }) => text)
})
const choices = computed(
  () => props.message.asks?.options.map((label, index) => ({ value: String(index), label })) ?? []
)
</script>

<template>
  <article class="min-w-0 rounded-xl border border-default bg-elevated px-4 pt-1 pb-3">
    <div class="flex min-h-11 items-center gap-x-2.5 text-sm text-muted">
      <h2 class="m-0 min-w-0 truncate text-sm font-semibold">{{ message.from ?? t.you }}</h2>
      <AgeWord class="flex-none" :ms="message.agoMs" />
      <CopyAnswer class="-mr-2 ml-auto" :text="message.body" bare />
    </div>
    <MessageText v-if="message.from" :text="message.body" />
    <p v-else class="m-0 leading-relaxed wrap-anywhere whitespace-pre-wrap">{{ message.body }}</p>
    <p v-if="message.cut" class="m-0 mt-1 text-sm text-muted">{{ t.inbox.cut }}</p>
    <div v-if="word" class="mt-3" data-slot="asked">
      <StateWord :look="chatLooks['needs-you']" :text="word" />
      <dl v-if="facts.length" class="m-0 mt-2 grid gap-2 text-sm">
        <div v-for="fact in facts" :key="fact.name">
          <dt class="text-muted">{{ fact.name }}</dt>
          <dd class="m-0 wrap-anywhere">{{ fact.text }}</dd>
        </div>
      </dl>
      <ChoiceRows
        v-if="choices.length && answers"
        v-model="option"
        :label="word"
        :choices="choices"
        :disabled="locked"
      />
      <ul v-else-if="choices.length" class="m-0 mt-2 pl-5">
        <li v-for="choice in choices" :key="choice.value" class="wrap-anywhere">{{ choice.label }}</li>
      </ul>
    </div>
  </article>
</template>
