<script setup lang="ts">
/**
 * Die Einzelansicht einer Akte, die sich als Ganzes nicht lesen ließ (native-pull-requests/29): was davon lesbar war und
 * der Grund. Mehr nicht: Zu vergleichen, zuzuordnen oder zu senden gibt es nichts, solange die Datei so bleibt.
 */
import { computed } from 'vue'
import type { PrDamage as Damage, PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import PrDamage from './PrDamage.vue'
import PrDraftKept from './PrDraftKept.vue'

defineProps<{ pr: PullRequest & { damage: Damage } }>()
const t = usePrMessages()
const m = computed(() => t.value.pullRequests)
</script>
<template>
  <h1 tabindex="-1">{{ pr.title }}</h1>
  <p v-if="pr.stage">{{ m.stages[pr.stage] }}</p>
  <PrDamage :damage="pr.damage" />
  <h2>{{ m.description }}</h2>
  <p class="description">{{ pr.description || '–' }}</p>
  <PrDraftKept :id="pr.id" />
</template>
<style scoped>
.description {
  white-space: pre-wrap;
}
</style>
