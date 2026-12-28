<script setup lang="ts">
/** Unter wem ein Pull Request im eigenen Baum steht und wer unter ihm (remote-control/320); ein Tipp öffnet ihn. */
import { computed } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import PullRow from './PullRow.vue'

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
  <section v-for="{ title, rows } in groups" :key="title" class="mt-5">
    <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ title }}</h2>
    <div class="-mx-3">
      <PullRow v-for="one in rows" :key="one.id" :pull="one" @click="navigation.go({ tab: 'pulls', pull: one })" />
    </div>
  </section>
</template>
