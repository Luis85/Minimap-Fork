<script setup lang="ts">
/** Aktionen zum geöffneten Entwurf. Die Zustimmung zum Veröffentlichen bleibt an der Vorschau (release/08). */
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
}>()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
const feedback = useFeedbackStore()
const deleteButton = useTemplateRef('deleteButton')
const showRemove = computed(
  () => feedback.draft && !feedback.removed && !feedback.preview && !feedback.unread && !feedback.verifying
)
const removeDisabled = computed(() => feedback.blocked || feedback.dirty || feedback.saving)
const savedId = computed(() =>
  (feedback.unread || feedback.verifying) && !feedback.removed ? feedback.draft?.id : undefined
)
const checkable = computed(() => feedback.state?.kind === 'unclear' && !feedback.removed)
const reason = computed(() => {
  if (props.hasPost) return undefined
  if (feedback.tooLarge) return words.value.tooLong
  if (!feedback.ready) return words.value.incomplete
  return undefined
})

function readSaved() {
  if (savedId.value) emit('select', savedId.value)
}

defineExpose({ focusRemove: () => deleteButton.value?.focus() })
</script>

<template>
  <footer class="actions">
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
    <button v-else-if="savedId" type="button" class="button" :disabled="feedback.blocked" @click="readSaved">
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
      class="button primary"
      :disabled="!feedback.canPreview"
      @click="emit('preview')"
    >
      {{ words.preview }}
    </button>
  </footer>
</template>

<style scoped>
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
}
</style>
