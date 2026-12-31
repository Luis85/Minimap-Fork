<script setup lang="ts">
/** Rückfrage im bereits geöffneten Dialog, auch auf der Startseite ohne Ordner. */
import { computed, onMounted, useTemplateRef } from 'vue'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { trapTab } from '../../menus/focus-trap'
import { useFeedbackStore } from '../../stores/feedback'

const props = defineProps<{ remove: boolean; closing: boolean }>()
const emit = defineEmits<{ back: []; confirm: [] }>()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
const question = useTemplateRef('question')
const cancel = useTemplateRef('cancel')
const links = computed(() => {
  if (!props.remove) return feedback.pendingIssues
  return feedback.receipt ? [feedback.receipt.issue] : []
})
const warning = computed(() => {
  const t = words.value
  if (props.remove) {
    if (feedback.issue) return t.keepIssue
    return feedback.state?.kind === 'unclear' ? t.keepUnknown : ''
  }
  return feedback.dirty ? t.unsavedClose : ''
})
const title = computed(() => {
  if (props.remove) return words.value.confirmRemove
  return feedback.dirty ? words.value.discardQuestion : words.value.pendingTitle
})
const confirm = computed(() => {
  if (props.remove) return words.value.removeQuestion
  return feedback.dirty ? words.value.discard : words.value.pendingClose
})

onMounted(() => cancel.value?.focus())
</script>

<template>
  <div
    class="dialog-actions"
    ref="question"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="feedback-question"
    :aria-describedby="warning || links.length ? 'feedback-hint' : undefined"
    @keydown.tab="trapTab(question, $event, { preventScroll: false })"
  >
    <div class="question">
      <p id="feedback-question">{{ title }}</p>
      <div id="feedback-hint" class="hint">
        <p v-if="warning">{{ warning }}</p>
        <p v-if="links.length">{{ words.pendingWarning }}</p>
        <a
          v-for="issue in links"
          :key="issue.number"
          :href="issue.url"
          tabindex="0"
          @click.prevent="api.app.openExternal({ url: issue.url })"
          >{{ words.issue }} #{{ issue.number }}</a
        >
      </div>
    </div>
    <button ref="cancel" type="button" class="button" :disabled="closing" @click="emit('back')">
      {{ words.cancel }}
    </button>
    <button type="button" class="button danger" :disabled="closing" @click="$event.detail <= 1 && emit('confirm')">
      {{ confirm }}
    </button>
  </div>
</template>

<style scoped>
p {
  margin: 0;
}

.question,
.hint {
  display: grid;
  gap: 4px;
  overflow-wrap: anywhere;
}

.question {
  flex-basis: 100%;
}

a {
  justify-self: start;
  color: var(--accent);
  user-select: text;
}
</style>
