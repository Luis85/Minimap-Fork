<script setup lang="ts">
/**
 * Sagt, was mit einer Entscheidung geschah, die ein neuer offener Punkt wegnahm (testarchitektur/113): „Abnehmen“ nahm
 * nichts ab, der geschriebene Auftrag zum Zurückgeben bleibt erhalten (workflow-board/100). Der Hinweis geht, sobald die
 * Entscheidung wieder da ist.
 */
import { computed } from 'vue'
import type { GuidedReview } from '../../composables/use-guided-review'
import { useMessages } from '../../composables/use-i18n'
import { useReturnDraftsStore } from '../../stores/return-drafts'
import { useReviewActionsStore } from '../../stores/review-actions'

const props = defineProps<{ path: string; guide: GuidedReview }>()
const store = useReviewActionsStore()
const drafts = useReturnDraftsStore()
const t = useMessages()
store.missed = undefined
const text = computed(() => {
  const { missed } = store
  if (missed?.path !== props.path || !props.guide.active || !props.guide.current) return undefined
  const words = t.value.workflow.quickAccept
  if (missed.kind === 'accept') return words.missed
  return drafts.written(props.path) ? words.kept : undefined
})
</script>
<template>
  <p v-if="text" class="notice" role="status">{{ text }}</p>
</template>
