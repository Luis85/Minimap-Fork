<script setup lang="ts">
/**
 * Daumen hoch, Daumen runter und ein Fragezeichen unter der neuesten Antwort (remote-control/206, 220): Ein Tipper
 * schickt dem Agenten den Text dazu.
 */
import { computed } from 'vue'
import { CircleQuestionMark, ThumbsDown, ThumbsUp } from '@lucide/vue'
import { useReading } from '../../composables/use-reading'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ locked: boolean }>()
const emit = defineEmits<{ judge: [text: string] }>()
const t = useRemoteText()
const verdicts = computed(() => [
  // Dieselben Wörter in jeder Sprache: Sie gelten dem Agenten.
  { text: 'accepted', icon: ThumbsUp },
  { text: 'denied', icon: ThumbsDown },
  { text: t.value.verdict.help, icon: CircleQuestionMark }
])
const read = useReading()
function judge(text: string): void {
  emit('judge', text)
  read()
}
</script>

<template>
  <span class="verdict" role="group" :aria-label="t.verdict.title">
    <button
      v-for="{ text, icon } in verdicts"
      :key="text"
      type="button"
      class="icon-button"
      :aria-label="t.verdict.sends(text)"
      :disabled="locked"
      @click="judge(text)"
    >
      <component :is="icon" :size="18" aria-hidden="true" />
    </button>
  </span>
</template>

<style scoped>
.verdict {
  display: flex;
  flex: none;
  gap: 4px;
  margin-left: auto;
}

button {
  color: var(--muted);
  background: none;
  border: 0;
}
</style>
