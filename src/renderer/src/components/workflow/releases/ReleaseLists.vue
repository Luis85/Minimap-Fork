<script setup lang="ts">
/** Die Releases der gewählten Liste: ungültige Dateien zuerst, darunter die offenen als Bahnen oder die abgeschlossenen. */
import type { ReleaseList } from '../../../frame/pages'
import { useReleasesStore } from '../../../stores/releases'
import type { ReleaseSource } from '../../../workflow/releases-view'
import ClosedReleases from './ClosedReleases.vue'
import InvalidReleases from './InvalidReleases.vue'
import ReleaseLane from './ReleaseLane.vue'

defineProps<{ list: ReleaseList; source: ReleaseSource }>()

const releases = useReleasesStore()
</script>

<template>
  <InvalidReleases v-if="releases.lists.invalid.length" :files="releases.lists.invalid" />
  <ClosedReleases
    v-if="list === 'closed' && releases.lists.closed.length"
    :releases="releases.lists.closed"
    :source="source"
  />
  <div v-else-if="list === 'open'" class="lanes">
    <ReleaseLane v-for="one in releases.lists.open" :key="one.fileName" :entry="one" :source="source" />
  </div>
</template>

<style scoped>
/* Die Bahnen rollen nebeneinander, jede für sich senkrecht. */
.lanes {
  display: flex;
  flex: 1;
  gap: 12px;
  min-height: 240px;
  padding-bottom: 4px;
  overflow-x: auto;
}
</style>
