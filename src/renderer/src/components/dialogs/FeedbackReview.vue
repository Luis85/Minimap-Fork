<script setup lang="ts">
/** Ein Suchtreffer ist ein Vorschlag. Nur eine Entscheidung zur sichtbaren Liste zählt (release/08). */
import { computed, useTemplateRef } from 'vue'
import { FEEDBACK_REPOSITORY, type FeedbackDecision, type FeedbackReview } from '../../../../shared/feedback'
import { api } from '../../app/api'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { useFeedbackStore } from '../../stores/feedback'
import FeedbackMatch from './FeedbackMatch.vue'

const props = defineProps<{ review: FeedbackReview }>()
const emit = defineEmits<{ decide: [decision: FeedbackDecision] }>()
const feedback = useFeedbackStore()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
const heading = useTemplateRef('heading')
const issues = `https://github.com/${FEEDBACK_REPOSITORY}/issues`
const date = computed(() => new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeStyle: 'medium' }))

function choose(event: MouseEvent, number?: number) {
  if (event.detail > 1 || feedback.blocked) return
  const { token } = props.review
  emit('decide', number === undefined ? { kind: 'none', token } : { kind: 'mine', number, token })
}

defineExpose({ focus: () => heading.value?.focus() })
</script>

<template>
  <section class="review" aria-labelledby="feedback-review-title">
    <h3 id="feedback-review-title" ref="heading" tabindex="-1">{{ words.reviewTitle }}</h3>
    <p v-if="feedback.reason === 'feedback-changed'" role="alert">{{ words.selectionChanged }}</p>
    <p v-if="!review.candidates.length">{{ words.notFound }}</p>
    <ul v-else>
      <FeedbackMatch
        v-for="item in review.candidates"
        :key="item.number"
        :item="item"
        :date="date"
        :disabled="feedback.blocked"
        @choose="choose($event, item.number)"
      />
    </ul>
    <a :href="issues" @click.prevent="api.app.openExternal({ url: issues })">{{ words.issueList }}</a>
    <p id="feedback-duplicate">{{ words.duplicate }}</p>
    <button
      v-if="review.canRelease"
      type="button"
      class="button"
      aria-describedby="feedback-duplicate"
      :disabled="feedback.blocked"
      @click="choose($event)"
    >
      {{ words.none }}
    </button>
    <p v-else class="hint">{{ words.errors[review.timeUnknown ? 'feedback-check-clock' : 'feedback-wait'] }}</p>
  </section>
</template>

<style scoped>
.review {
  display: grid;
  gap: 8px;
  min-width: 0;
  overflow-wrap: anywhere;
  user-select: text;
  border-bottom: 1px solid var(--line);
  padding-block-end: 16px;
}

h3,
p,
ul {
  margin: 0;
}

ul {
  padding: 0;
  list-style: none;
}

a {
  justify-self: start;
  color: var(--accent);
}

.button {
  justify-self: start;
  max-width: 100%;
  white-space: normal;
}
</style>
