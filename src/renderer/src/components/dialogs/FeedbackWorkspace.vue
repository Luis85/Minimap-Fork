<script setup lang="ts">
/** Entwurf, Vorschau und Treffer teilen sich den Bereich oberhalb der festen Aktionen. */
import { useTemplateRef } from 'vue'
import type { FeedbackDecision, FeedbackPost as Post } from '../../../../shared/feedback'
import { useMessages } from '../../composables/use-i18n'
import { useFeedbackStore } from '../../stores/feedback'
import FeedbackDraftList from './FeedbackDraftList.vue'
import FeedbackEditor from './FeedbackEditor.vue'
import FeedbackPost from './FeedbackPost.vue'
import FeedbackReview from './FeedbackReview.vue'

defineProps<{ post: Post | undefined }>()
const emit = defineEmits<{ select: [id?: string]; decide: [choice: FeedbackDecision] }>()
const messages = useMessages()
const feedback = useFeedbackStore()
const editor = useTemplateRef('editor')
const displayed = useTemplateRef('displayed')
const review = useTemplateRef('review')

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
    </div>
  </div>
</template>

<style scoped>
.workspace {
  display: grid;
  grid-template-columns: minmax(236px, 28%) minmax(0, 1fr);
  min-height: 0;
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

@media (max-width: 580px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, min(136px, 45%)) minmax(0, 1fr);
  }
}

@media (max-height: 380px) {
  /* Bei wenig Höhe scrollt der Dialog, damit Vorschau und Aktionen Platz behalten. */
  .workspace {
    display: block;
    flex: none;
    height: auto;
  }

  .content {
    overflow: visible;
  }
}
</style>
