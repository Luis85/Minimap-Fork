<script setup lang="ts">
/** Der Reiter „Umfang“ auf der Seite eines Releases: die Risiken und die Einträge mit ihren Tickets. */
import type { Release } from '../../../../../shared/releases/model'
import { useMessages } from '../../../composables/use-i18n'
import type { ReleaseSource, ScopeCard } from '../../../workflow/releases-view'
import ReleaseRisks from './ReleaseRisks.vue'
import ScopeRows from './ScopeRows.vue'

defineProps<{ release: Release; source: ReleaseSource; cards: readonly ScopeCard[] }>()

const t = useMessages()
</script>

<template>
  <ReleaseRisks :release="release" :source="source" />
  <section v-if="cards.length" class="scope" aria-labelledby="release-scope">
    <h2 id="release-scope">{{ t.workflow.releases.fields.scope }}</h2>
    <ScopeRows :cards="cards" />
  </section>
</template>

<style scoped>
.scope {
  max-width: 860px;
}

.scope h2 {
  margin: 0 0 8px;
  font-size: var(--text-base);
  font-weight: 700;
}
</style>
