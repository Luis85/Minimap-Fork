<script setup lang="ts">
/** Der Bereich unter den Reitern (`ReleaseTabs`) auf der Seite eines Releases: ein Zweig je Reiter. */
import type { CriteriaView } from '../../../workflow/release-criteria'
import type { ReleaseSource, ScopeCard, ShownRelease } from '../../../workflow/releases-view'
import ReleaseCriteria from './ReleaseCriteria.vue'
import ReleaseNotes from './ReleaseNotes.vue'
import ReleaseScope from './ReleaseScope.vue'

defineProps<{
  tab: 'scope' | 'criteria' | 'notes'
  entry: ShownRelease
  source: ReleaseSource
  cards: readonly ScopeCard[]
  criteria: CriteriaView
}>()
</script>

<template>
  <div id="release-panel" role="tabpanel" :aria-labelledby="`release-tab-${tab}`">
    <ReleaseScope v-if="tab === 'scope'" :release="entry.release" :source="source" :cards="cards" />
    <ReleaseCriteria v-else-if="tab === 'criteria'" :entry="entry" :view="criteria" />
    <ReleaseNotes v-else :entry="entry" />
  </div>
</template>
