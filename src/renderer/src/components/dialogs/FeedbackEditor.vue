<script setup lang="ts">
/** Eingabefelder für einen lokalen Feedback-Entwurf (release/08). */
import { computed, useId, useTemplateRef } from 'vue'
import { FEEDBACK_LIMITS, type FeedbackFields } from '../../../../shared/feedback'
import { useMessages } from '../../composables/use-i18n'
import { useFeedbackStore } from '../../stores/feedback'

defineProps<{ system: string }>()

const t = useMessages()
const feedback = useFeedbackStore()
const id = useId()
const titleField = useTemplateRef<HTMLInputElement>('titleField')

function field<Key extends keyof FeedbackFields>(key: Key) {
  return computed({
    get: () => feedback.fields[key],
    set: (value: FeedbackFields[Key]) => {
      if (value !== feedback.fields[key]) feedback.update({ [key]: value })
    }
  })
}

const kind = field('kind')
const title = field('title')
const description = field('description')
const steps = field('steps')
const stepsTooLong = computed(() => steps.value.length > FEEDBACK_LIMITS.steps)
const includeVersion = field('includeVersion')
const includeSystem = field('includeSystem')

function focus() {
  titleField.value?.focus()
}

defineExpose({ focus })
</script>

<template>
  <div class="feedback-editor form-dialog">
    <fieldset :disabled="feedback.locked">
      <legend class="caption">{{ t.feedback.kind }}</legend>
      <div class="kinds">
        <label class="check-toggle">
          <input v-model="kind" type="radio" :name="id" value="problem" />
          {{ t.feedback.problem }}
        </label>
        <label class="check-toggle">
          <input
            v-model="kind"
            type="radio"
            :name="id"
            value="idea"
            :disabled="stepsTooLong"
            :aria-describedby="stepsTooLong ? `${id}-shorten` : undefined"
          />
          {{ t.feedback.idea }}
        </label>
      </div>
      <p v-if="stepsTooLong" :id="`${id}-shorten`" class="hint">{{ t.feedback.shortenSteps }}</p>
    </fieldset>

    <label class="field">
      <span class="caption">{{ t.feedback.title }}</span>
      <input ref="titleField" v-model="title" type="text" autocomplete="off" required :disabled="feedback.locked" />
    </label>
    <label class="field">
      <span class="caption">{{ t.feedback.description }}</span>
      <textarea v-model="description" rows="5" required :disabled="feedback.locked"></textarea>
    </label>
    <label v-if="kind === 'problem' || stepsTooLong" class="field">
      <span class="caption"> {{ t.feedback.steps }} <small>{{ t.feedback.optional }}</small> </span>
      <textarea v-model="steps" rows="3" :disabled="feedback.locked"></textarea>
    </label>

    <fieldset :disabled="feedback.locked">
      <legend class="caption">{{ t.feedback.details }}</legend>
      <div class="details">
        <div class="detail">
          <label class="check-toggle">
            <input v-model="includeVersion" type="checkbox" :aria-describedby="`${id}-version`" />
            {{ t.feedback.includeVersion }}
          </label>
          <small :id="`${id}-version`">{{ feedback.version }}</small>
        </div>
        <div class="detail">
          <label class="check-toggle">
            <input v-model="includeSystem" type="checkbox" :aria-describedby="`${id}-system`" />
            {{ t.feedback.includeSystem }}
          </label>
          <small :id="`${id}-system`">{{ system }}</small>
        </div>
      </div>
    </fieldset>
  </div>
</template>

<style scoped>
.feedback-editor {
  display: grid;
  gap: 12px;
  min-inline-size: 0;
}

fieldset {
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  margin-block-end: 4px;
  padding: 0;
}

.kinds,
.detail {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.detail {
  align-items: baseline;
}

.details {
  display: grid;
  gap: 8px;
}

.check-toggle {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

fieldset:disabled .check-toggle {
  cursor: default;
}

input[type='text'],
textarea {
  inline-size: 100%;
  min-inline-size: 0;
}
</style>
