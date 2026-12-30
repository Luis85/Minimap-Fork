<script setup lang="ts">
/** Was aus einer Frage wurde (remote-control/431, 432): die Antwort, die gilt, warum der Agent sie noch nicht hat, und der überholte eigene Text. */
import type { AnswerHold } from '../../../../../shared/interactions/answer-hold'
import { useRemoteText } from '../../composables/use-remote-text'
import CopyAnswer from './CopyAnswer.vue'

defineProps<{ hold: AnswerHold | undefined; settled: string | undefined; unsent: string }>()
const t = useRemoteText()
</script>

<template>
  <p v-if="settled" class="settled">{{ settled }}</p>
  <p v-if="hold" class="note">{{ t.questions.hold[hold] }}</p>
  <div v-if="unsent" class="unsent">
    <p class="note">{{ t.questions.unsent }}</p>
    <p>{{ unsent }}</p>
    <CopyAnswer :text="unsent" />
  </div>
</template>

<style scoped>
.note {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.settled,
.unsent p:not(.note) {
  margin: 8px 0 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
