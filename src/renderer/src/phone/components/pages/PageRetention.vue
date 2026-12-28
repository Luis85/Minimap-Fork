<script setup lang="ts">
/** Wie lange der Rechner Berichte behält, und wo es sich ändern lässt (remote-control/256); ältere Fassungen nennen es nicht. */
import type { RemotePageList } from '../../../../../shared/remote/pages'
import { useRemoteText } from '../../composables/use-remote-text'
import FactRow from '../ui/FactRow.vue'

defineProps<{ retention: RemotePageList['retention'] }>()
const t = useRemoteText()
</script>

<template>
  <dl v-if="retention" class="mx-1 mt-6 mb-0 text-sm">
    <FactRow :name="t.reports.retention">
      <span class="block">{{ t.reports.retentionChoice[retention] }}</span>
      <span class="block">{{ t.reports.retentionPlace }}</span>
    </FactRow>
  </dl>
</template>
