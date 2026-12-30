<script setup lang="ts">
/** Aktionen zum geöffneten Entwurf. Die Zustimmung gilt nur für die angezeigte Vorschau (release/08). */
import { computed, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useFeedbackStore } from '../../stores/feedback'

const props = defineProps<{ hasPost: boolean }>()
const emit = defineEmits<{
  remove: []
  copy: []
  edit: []
  select: [id: string]
  check: []
  preview: []
  publish: [token: string]
}>()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
const deleteButton = useTemplateRef('deleteButton')
const savedButton = useTemplateRef('savedButton')
const showRemove = computed(
  () =>
    feedback.draft &&
    !feedback.removed &&
    !feedback.preview &&
    !feedback.unread &&
    !feedback.verifying &&
    !feedback.sending
)
const removeDisabled = computed(() => feedback.blocked || feedback.dirty || feedback.saving)
const savedId = computed(() =>
  (feedback.unread || feedback.verifying) && !feedback.removed ? feedback.draft?.id : undefined
)
const checkable = computed(() => feedback.state?.kind === 'unclear' && !feedback.removed && !feedback.sending)
const reason = computed(() => {
  if (props.hasPost) return undefined
  if (feedback.tooLarge) return words.value.tooLong
  if (!feedback.ready) return words.value.incomplete
  return undefined
})

// Auch ein verspäteter Klick behält die Zustimmung genau der angezeigten Vorschau.
const confirmation = computed(() => {
  const token = feedback.preview?.token
  return {
    click(event: MouseEvent) {
      if (token && event.detail <= 1) emit('publish', token)
    }
  }
})

function readSaved() {
  if (savedId.value) emit('select', savedId.value)
}

defineExpose({ focusRemove: () => deleteButton.value?.focus(), focusSaved: () => savedButton.value?.focus() })
</script>

<template>
  <footer class="actions">
    <!-- Nie an die Stelle des Vorschauknopfs rücken, auch bei sofortiger Antwort. -->
    <button
      v-if="feedback.preview"
      :key="feedback.preview.token"
      type="button"
      class="button primary publish"
      aria-describedby="feedback-post-info"
      :disabled="feedback.blocked"
      v-on="confirmation"
    >
      {{ words.publish }}
    </button>
    <button
      v-if="showRemove"
      ref="deleteButton"
      type="button"
      class="button quiet"
      :disabled="removeDisabled"
      @click="emit('remove')"
    >
      {{ words.remove }}
    </button>
    <p v-if="reason" class="dialog-note" :role="feedback.tooLarge ? 'alert' : undefined">{{ reason }}</p>
    <button type="button" class="button quiet copy" @click="emit('copy')">{{ words.copy }}</button>
    <button v-if="feedback.preview" type="button" class="button" :disabled="feedback.blocked" @click="emit('edit')">
      {{ words.edit }}
    </button>
    <button
      v-else-if="savedId"
      ref="savedButton"
      type="button"
      class="button"
      :disabled="feedback.blocked"
      @click="readSaved"
    >
      {{ words.savedDraft }}
    </button>
    <button
      v-else-if="checkable"
      type="button"
      class="button primary"
      :disabled="feedback.blocked"
      @click="emit('check')"
    >
      {{ feedback.receipt ? words.saveLink : words.check }}
    </button>
    <button
      v-else-if="!hasPost"
      type="button"
      class="button primary preview-trigger"
      :disabled="!feedback.canPreview"
      @click="emit('preview')"
    >
      {{ words.preview }}
    </button>
  </footer>
</template>

<style scoped>
.publish {
  margin-inline-end: auto;
}

.copy {
  margin-inline-start: auto;
}

.actions .button {
  max-width: 100%;
  white-space: normal;
}

@media (max-width: 580px) {
  .actions .dialog-note {
    flex-basis: 100%;
    order: -1;
  }

  .actions .publish,
  .actions .preview-trigger {
    max-width: calc((100% - 8px) / 2);
    overflow-wrap: anywhere;
  }
}
</style>
