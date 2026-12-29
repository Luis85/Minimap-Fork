<script setup lang="ts">
/** Fortschritt, Fehler und Kopierrückmeldung im Feedbackdialog (release/08). */
import { computed, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useShownSurface } from '../../composables/use-shown-surface'
import { copyOf } from '../../frame/feedback'
import { useFeedbackStore } from '../../stores/feedback'
import LoadingNotice from '../ui/LoadingNotice.vue'
import FeedbackSaveError from './FeedbackSaveError.vue'

const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
const manual = useTemplateRef('manual')

const progress = computed(() => {
  const action = feedback.activity
  if (action === 'reading') return words.value.loadingDraft
  return action ? words.value[action] : undefined
})
const error = computed(() => (feedback.review && feedback.reason === 'feedback-changed' ? '' : feedback.message))
const pending = computed(() => feedback.pendingIssues.some((entry) => entry.number !== feedback.receipt?.issue.number))
const showNotice = computed(
  () => progress.value || error.value || feedback.staying || pending.value || feedback.copied !== undefined
)
// Beim Kopieren von Hand erscheint hier der gesamte Text, unabhängig vom geöffneten Ordner.
useShownSurface(() => (showNotice.value ? { root: undefined } : undefined))
const staysOpen = computed(() => {
  if (!feedback.staying) return undefined
  if (feedback.dirty) return words.value.staysOpen
  if (feedback.pendingIssues.length) return words.value.pendingStay
  return undefined
})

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
    <p v-if="staysOpen" role="alert">{{ staysOpen }}</p>
    <p v-if="pending && !staysOpen" role="alert">{{ words.pendingLink }}</p>
    <p v-if="feedback.reason === 'feedback-released'" role="status">{{ feedback.message }}</p>
    <FeedbackSaveError v-else-if="error" />
    <p v-if="feedback.copied" role="status">{{ words.copied }}</p>
    <template v-else-if="feedback.copied === false">
      <p role="alert">{{ words.copyFailed }}</p>
      <textarea ref="manual" readonly rows="3" :aria-label="words.manualCopy" :value="copyOf(feedback.text)"></textarea>
    </template>
  </div>
</template>

<style scoped>
.feedback-notice {
  display: grid;
  flex-shrink: 0;
  max-height: min(240px, 32dvh);
  overflow: auto;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--line);
}

p {
  margin: 0;
}
</style>
