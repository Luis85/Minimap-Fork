<script setup lang="ts">
/** Daumen hoch und runter unter der neuesten Antwort (remote-control/206): Ein Tipper schickt dem Agenten das Wort dazu. */
import { ThumbsDown, ThumbsUp } from '@lucide/vue'
import { useReading } from '../../composables/use-reading'
import { useRemoteText } from '../../composables/use-remote-text'
import type { Verdict } from '../../composables/use-session'

defineProps<{ locked: boolean }>()
const emit = defineEmits<{ judge: [verdict: Verdict] }>()
/** Dieselben Wörter in jeder Sprache: Sie gelten dem Agenten. */
const verdicts = [
  { word: 'accepted', icon: ThumbsUp },
  { word: 'denied', icon: ThumbsDown }
] as const
const t = useRemoteText()
const read = useReading()
function judge(word: Verdict): void {
  emit('judge', word)
  read()
}
</script>

<template>
  <span class="verdict" role="group" :aria-label="t.verdict.title">
    <button
      v-for="{ word, icon } in verdicts"
      :key="word"
      type="button"
      class="icon-button"
      :aria-label="t.verdict.sends(word)"
      :disabled="locked"
      @click="judge(word)"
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
