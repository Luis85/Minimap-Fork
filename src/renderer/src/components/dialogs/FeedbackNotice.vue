<script setup lang="ts">
/** Fortschritt, Fehler und Kopierrückmeldung im Feedbackdialog (release/08). */
import { computed, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { copyOf } from '../../frame/feedback'
import { useFeedbackStore } from '../../stores/feedback'
import LoadingNotice from '../ui/LoadingNotice.vue'

const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
const manual = useTemplateRef('manual')

const progress = computed(() => {
  const action = feedback.activity
  if (action === 'reading') return words.value.loadingDraft
  return action ? words.value[action] : undefined
})
const showNotice = computed(
  () => progress.value || feedback.message || feedback.staying || feedback.copied !== undefined
)
const staysOpen = computed(() => feedback.staying && feedback.dirty)
const showSaveAsNew = computed(() => feedback.dirty && !feedback.verifying && feedback.failure !== 'over-limit')
const showRetry = computed(
  () =>
    showSaveAsNew.value &&
    !['unconfirmed', 'feedback-changed', 'feedback-missing', 'feedback-locked'].includes(feedback.failure ?? '')
)
const retryDisabled = computed(() => feedback.locked || feedback.saving)

function copyFocused(): boolean {
  return !!manual.value && document.activeElement === manual.value
}

/** Markiert bei einem Kopierfehler den Text für das Kopieren von Hand. */
function selectCopy(): void {
  if (feedback.copied !== false) return
  manual.value?.focus()
  manual.value?.select()
}

defineExpose({ copyFocused, selectCopy })
</script>

<template>
  <div v-if="showNotice" class="feedback-notice">
    <LoadingNotice v-if="progress" :label="progress" />
    <p v-if="staysOpen" role="alert">{{ words.staysOpen }}</p>
    <p v-if="feedback.reason === 'not-found'" role="status">{{ feedback.message }}</p>
    <div v-else-if="feedback.message" class="error-row">
      <div class="error" role="alert">
        <p>{{ feedback.message }}</p>
        <p v-if="feedback.reason === 'signed-out'">{{ words.signedOutHelp }}</p>
      </div>
      <button v-if="showRetry" type="button" class="button" :disabled="retryDisabled" @click="feedback.retry()">
        {{ words.retry }}
      </button>
      <button v-if="showSaveAsNew" type="button" class="button" :disabled="retryDisabled" @click="feedback.retry(true)">
        {{ words.saveAsNew }}
      </button>
    </div>
    <p v-if="feedback.copied" role="status">{{ words.copied }}</p>
    <template v-else-if="feedback.copied === false">
      <p role="alert">{{ words.copyFailed }}</p>
      <textarea ref="manual" readonly rows="3" :aria-label="words.manualCopy" :value="copyOf(feedback.text)"></textarea>
    </template>
  </div>
</template>

<style scoped>
p {
  margin: 0;
}
</style>
