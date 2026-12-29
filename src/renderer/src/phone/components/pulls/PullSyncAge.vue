<script setup lang="ts">
/** Wie alt der Abgleich ist, bei mehreren Projekten der älteste: leise im Kopf, und das Erste, was bei wenig Platz weicht. */
import { computed } from 'vue'
import type { RemotePullList } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import { syncAge } from '../../pulls/pull-list'
import AgeWord from '../ui/AgeWord.vue'

const props = defineProps<{ projects: RemotePullList['projects'] }>()
const t = useRemoteText()
const age = computed(() => {
  const ages = props.projects.map(syncAge).filter((ms) => ms !== undefined)
  return ages.length ? Math.max(...ages) : undefined
})
</script>

<template>
  <span v-if="age !== undefined" data-slot="sync" class="min-w-0 shrink-[999] truncate"
    >{{ t.pulls.synced }}{{ ' ' }}<AgeWord :ms="age"
  /></span>
</template>
