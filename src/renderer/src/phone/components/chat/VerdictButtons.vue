<script setup lang="ts">
/**
 * Daumen hoch, Daumen runter und ein Fragezeichen unter der neuesten Antwort (remote-control/206, 220): Ein Tipper
 * schickt dem Agenten den Text dazu.
 */
import UButton from '@nuxt/ui/components/Button.vue'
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
    <UButton
      v-for="{ text, icon } in verdicts"
      :key="text"
      class="text-muted"
      square
      :icon="icon"
      color="neutral"
      variant="ghost"
      :ui="{ leadingIcon: 'size-4.5' }"
      :aria-label="t.verdict.sends(text)"
      :disabled="locked"
      @click="judge(text)"
    />
  </span>
</template>

<style scoped>
.verdict {
  display: flex;
  flex: none;
  gap: 4px;
  margin-left: auto;
}
</style>
