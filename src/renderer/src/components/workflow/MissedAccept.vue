<script setup lang="ts">
/**
 * Sagt, dass ein Klick auf „Abnehmen“ nichts abnahm: Beim Warten auf den Stand kam ein offener Punkt dazu und nahm die
 * Entscheidung samt Klick weg (testarchitektur/113). Der Hinweis geht, sobald die Entscheidung wieder da ist.
 */
import { computed } from 'vue'
import type { GuidedReview } from '../../composables/use-guided-review'
import { useMessages } from '../../composables/use-i18n'
import { useReviewActionsStore } from '../../stores/review-actions'

const props = defineProps<{ path: string; guide: GuidedReview }>()
const store = useReviewActionsStore()
const t = useMessages()
store.missed = undefined
const shown = computed(() => store.missed === props.path && props.guide.active && !!props.guide.current)
</script>
<template>
  <p v-if="shown" class="notice" role="status">{{ t.workflow.quickAccept.missed }}</p>
</template>
