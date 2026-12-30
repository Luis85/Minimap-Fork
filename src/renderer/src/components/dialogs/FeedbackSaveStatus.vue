<script setup lang="ts">
/** Versand ist sofort sichtbar. Nach einer Eingabe wartet die Live-Region, bis das Tippen ruht. */
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useFeedbackStore } from '../../stores/feedback'
import { cancelableTimer } from '../../util/timer'

const feedback = useFeedbackStore()
const messages = useMessages()
const settling = ref(false)
watch(
  [() => feedback.saving, () => feedback.fields],
  ([saving], _previous, onCleanup) => {
    settling.value = true
    if (!saving) onCleanup(cancelableTimer(() => (settling.value = false), 600))
  },
  { flush: 'sync' }
)

const sending = computed(() => feedback.activity === 'publishing' || feedback.sending)
const busy = computed(() => !feedback.sending && (settling.value || sending.value))
const saved = computed(() => {
  const words = messages.value.feedback
  if (sending.value) return words.sending
  if (feedback.saving) return words.saving
  if (feedback.dirty) return words.notSaved
  if (feedback.verifying) return undefined
  if (feedback.state?.kind === 'draft') return words.saved
  if (feedback.issue) return words.published
  return feedback.state && words[feedback.state.kind]
})
</script>

<template>
  <span class="saved" role="status" :aria-busy="busy">{{ saved }}</span>
</template>

<style scoped>
.saved {
  margin-inline-start: auto;
  color: var(--muted);
  font-size: var(--text-s);
}

@media (max-height: 380px) {
  .saved {
    overflow-wrap: anywhere;
  }
}
</style>
