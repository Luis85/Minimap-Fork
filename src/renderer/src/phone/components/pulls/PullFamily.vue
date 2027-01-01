<script setup lang="ts">
/** Unter wem ein Pull Request im eigenen Baum steht und wer unter ihm (remote-control/320); ein Tipp öffnet ihn. */
import { computed } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import PullGroup from './PullGroup.vue'

const props = defineProps<{ pull: RemotePull }>()
const { backlog, navigation } = usePhone()
const t = useRemoteText()
const groups = computed(() => {
  const rows = backlog.list.value?.rows ?? []
  // Der geöffnete kann aus einer älteren Antwort stammen; wo er steht, sagt die Liste.
  const under = (rows.find(({ id }) => id === props.pull.id) ?? props.pull).under
  return [
    { title: t.value.pulls.family.above, rows: rows.filter(({ id }) => id === under) },
    { title: t.value.pulls.family.below, rows: rows.filter((row) => row.under === props.pull.id) }
  ].filter((group) => group.rows.length)
})
</script>

<template>
  <PullGroup
    v-for="{ title, rows } in groups"
    :key="title"
    :title="title"
    :pulls="rows"
    @open="navigation.go({ tab: 'pulls', pull: $event })"
  />
</template>
