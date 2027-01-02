<script setup lang="ts">
/** Fehlermeldung im Feedbackdialog passend zum angezeigten Stand und den verfügbaren Speicheraktionen (release/08). */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useFeedbackStore } from '../../stores/feedback'

const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
const searching = computed(() => !feedback.dirty && feedback.state?.kind === 'unclear')
const problem = computed(() => {
  if (feedback.reason !== 'feedback-changed') return feedback.message
  if (searching.value) return words.value.searchChanged
  if (!feedback.dirty && feedback.state?.kind === 'draft') return words.value.savedDraftChanged
  return feedback.message
})
const signedOut = computed(() => (searching.value ? words.value.signedOutSearch : words.value.signedOutHelp))
const showSaveAsNew = computed(() => feedback.dirty && !feedback.verifying && feedback.failure !== 'over-limit')
const showRetry = computed(
  () =>
    showSaveAsNew.value &&
    !['unconfirmed', 'feedback-changed', 'feedback-missing', 'feedback-locked'].includes(feedback.failure ?? '')
)
const retryDisabled = computed(() => feedback.locked || feedback.saving)
</script>

<template>
  <div class="error-row">
    <div class="error" role="alert">
      <p>{{ problem }}</p>
      <p v-if="feedback.reason === 'signed-out'">{{ signedOut }}</p>
    </div>
    <button v-if="showRetry" type="button" class="button" :disabled="retryDisabled" @click="feedback.retry()">
      {{ words.retry }}
    </button>
    <button v-if="showSaveAsNew" type="button" class="button" :disabled="retryDisabled" @click="feedback.retry(true)">
      {{ words.saveAsNew }}
    </button>
  </div>
</template>

<style scoped>
p {
  margin: 0;
}
</style>
