<script setup lang="ts">
/** Eingabefelder und Längenzähler für einen lokalen Feedback-Entwurf (release/08). */
import { computed, useId, useTemplateRef } from 'vue'
import { FEEDBACK_LIMITS, type FeedbackFields } from '../../../../shared/feedback'
import { currentLocale, useMessages } from '../../composables/use-i18n'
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
const stepsTooLong = computed(() => steps.value.length > FEEDBACK_LIMITS.body)
const includeVersion = field('includeVersion')
const includeSystem = field('includeSystem')
const outgoingLength = computed(() => feedback.text.body.length)
const numbers = computed(() => new Intl.NumberFormat(currentLocale()))

function lengthCount(length: number, limit: number): string {
  const { format } = numbers.value
  return `${format(length)} / ${format(limit)}`
}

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

    <div class="field">
      <div class="length-row">
        <label :for="`${id}-title`" class="caption">{{ t.feedback.title }}</label>
        <small
          :id="`${id}-title-length`"
          class="length"
          :class="{ 'over-limit': title.length > FEEDBACK_LIMITS.title }"
        >
          {{ lengthCount(title.length, FEEDBACK_LIMITS.title) }}
        </small>
      </div>
      <input
        :id="`${id}-title`"
        ref="titleField"
        v-model="title"
        type="text"
        autocomplete="off"
        required
        :disabled="feedback.locked"
        :aria-describedby="`${id}-title-length`"
      />
    </div>
    <div class="field">
      <div class="length-row">
        <label :for="`${id}-description`" class="caption">{{ t.feedback.description }}</label>
        <small
          :id="`${id}-description-length`"
          class="length"
          :class="{ 'over-limit': description.length > FEEDBACK_LIMITS.body }"
        >
          {{ lengthCount(description.length, FEEDBACK_LIMITS.body) }}
        </small>
      </div>
      <textarea
        :id="`${id}-description`"
        v-model="description"
        rows="5"
        required
        :disabled="feedback.locked"
        :aria-describedby="`${id}-description-length`"
      ></textarea>
    </div>
    <div v-if="kind === 'problem' || stepsTooLong" class="field">
      <div class="length-row">
        <label :for="`${id}-steps`" class="caption">
          {{ t.feedback.steps }} <small>{{ t.feedback.optional }}</small>
        </label>
        <small :id="`${id}-steps-length`" class="length" :class="{ 'over-limit': stepsTooLong }">
          {{ lengthCount(steps.length, FEEDBACK_LIMITS.body) }}
        </small>
      </div>
      <textarea
        :id="`${id}-steps`"
        v-model="steps"
        rows="3"
        :disabled="feedback.locked"
        :aria-describedby="`${id}-steps-length`"
      ></textarea>
    </div>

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

    <p class="length-row outgoing-length">
      <span class="caption">{{ t.feedback.outgoingLength }}</span>
      <small class="length" :class="{ 'over-limit': outgoingLength > FEEDBACK_LIMITS.body }">
        {{ lengthCount(outgoingLength, FEEDBACK_LIMITS.body) }}
      </small>
    </p>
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
.detail,
.length-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.detail,
.length-row {
  align-items: baseline;
}

.length-row {
  min-inline-size: 0;
  margin: 0;
  overflow-wrap: anywhere;
}

.length {
  margin-inline-start: auto;
  font-variant-numeric: tabular-nums;
}

.length.over-limit {
  color: var(--red);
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
