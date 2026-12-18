<script setup lang="ts">
/**
 * Die Reiter im Editor eines Arbeitsstands (Ticket 54, 58, 64, 67, 76): Inhalt, Struktur, Freigaben,
 * Sessions, Reviews mit der Zahl offener Reviews, Ableitungen und Markdown.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { WORK_CONTEXT_VIEWS, type WorkContextView } from '../../work-contexts/editor'

defineProps<{ openReviews: number }>()
const view = defineModel<WorkContextView>({ required: true })

const t = useMessages()
const words = computed(() => t.value.workContextStructure)
/** Die Beschriftung eines Reiters; Reviews tragen zusätzlich ihre Zahl. */
const labels = computed<Record<WorkContextView, string>>(() => ({
  ...words.value.views,
  sessions: t.value.workContextSessions.tab,
  reviews: t.value.workContextReviews.tab,
  derivations: t.value.workContextDerivations.tab,
  exchange: t.value.workContextExchange.tab
}))
</script>

<template>
  <div class="views segmented" role="group" :aria-label="words.views.label">
    <button
      v-for="item in WORK_CONTEXT_VIEWS"
      :key="item"
      type="button"
      :aria-pressed="view === item"
      @click="view = item"
    >
      <template v-if="item === 'reviews'">{{ labels[item] }} <span class="count">{{ openReviews }}</span></template>
      <template v-else>{{ labels[item] }}</template>
    </button>
  </div>
</template>

<style scoped>
/* Die Reiter als Segmente (styles/buttons.css): Der gewählte liegt getönt mit Rahmen in der Rille. */
.views {
  flex-wrap: wrap;
  justify-self: start;
  max-width: 100%;
}

.count {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
