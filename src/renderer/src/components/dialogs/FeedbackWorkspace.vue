<script setup lang="ts">
/** Entwurf, Vorschau und Treffer teilen sich den Bereich oberhalb der festen Aktionen. */
import { computed, useTemplateRef } from 'vue'
import type { FeedbackDecision, FeedbackPost as Post } from '../../../../shared/feedback'
import { useMessages } from '../../composables/use-i18n'
import { useFeedbackStore } from '../../stores/feedback'
import FeedbackDraftList from './FeedbackDraftList.vue'
import FeedbackEditor from './FeedbackEditor.vue'
import FeedbackPost from './FeedbackPost.vue'
import FeedbackReview from './FeedbackReview.vue'

defineProps<{ post: Post | undefined }>()
const emit = defineEmits<{ select: [id?: string]; publish: [token: string]; decide: [choice: FeedbackDecision] }>()
const messages = useMessages()
const feedback = useFeedbackStore()
const editor = useTemplateRef('editor')
const displayed = useTemplateRef('displayed')
const review = useTemplateRef('review')

// Auch ein verspäteter Klick behält die Zustimmung genau der angezeigten Vorschau.
const confirmation = computed(() => {
  const token = feedback.preview?.token
  return {
    click(event: MouseEvent) {
      if (token && event.detail <= 1) emit('publish', token)
    }
  }
})

function focus() {
  const target = review.value ?? displayed.value ?? editor.value
  target?.focus()
}

defineExpose({ focus })
</script>

<template>
  <div class="workspace">
    <FeedbackDraftList @select="(id) => emit('select', id)" />
    <div class="content">
      <FeedbackReview
        v-if="feedback.review"
        ref="review"
        :key="feedback.review.token"
        :review="feedback.review"
        @decide="emit('decide', $event)"
      />
      <FeedbackPost v-if="post" ref="displayed" :post="post" />
      <template v-else>
        <p class="hint">{{ messages.feedback.privacy }}</p>
        <FeedbackEditor ref="editor" :system="feedback.system" />
      </template>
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
        {{ messages.feedback.publish }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.workspace {
  display: grid;
  grid-template-columns: minmax(210px, 28%) minmax(0, 1fr);
  min-height: min(210px, 45dvh);
  height: min(570px, 68dvh);
}

.content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  overflow: auto;
  padding: 16px;
}

p {
  margin: 0;
}

.publish {
  align-self: flex-end;
  flex-shrink: 0;
  max-width: 100%;
  white-space: normal;
}

@media (max-width: 680px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    min-height: min(320px, 55dvh);
  }
}
</style>
