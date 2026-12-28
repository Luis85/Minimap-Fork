<script setup lang="ts">
/** Sortierung, Schalter und Stufe über dem Backlog. Zur Wahl steht nur, was in der Liste vorkommt. */
import { computed } from 'vue'
import { pullNeedsYou, type RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import type { PullFilter } from '../../pulls/pull-list'
import { treeSorts } from '../../tree-list'
import FilterChip from '../ui/FilterChip.vue'
import ListBar from '../ui/ListBar.vue'

const props = defineProps<{
  /** Die Pull Requests des gewählten Projekts, ungefiltert. */
  rows: RemotePull[]
}>()
const filter = defineModel<PullFilter>('filter', { required: true })
const t = useRemoteText()
const messages = usePrMessages()

const sorts = computed(() => treeSorts.map((value) => ({ value, ...t.value.pulls.sorts[value] })))
const waiting = computed(() => props.rows.filter(pullNeedsYou).length)
/** Was vorkommt, und was gewählt ist, auch wenn es inzwischen nicht mehr vorkommt. */
const stages = computed(() => {
  const found = new Set<string | null | undefined>([...props.rows.map(({ stage }) => stage), filter.value.stage])
  const words = Object.entries(messages.value.pullRequests.stages) as [NonNullable<PullFilter['stage']>, string][]
  return words.flatMap(([value, name]) => (found.has(value) ? [{ value, name }] : []))
})
const change = (part: Partial<PullFilter>): void => void (filter.value = { ...filter.value, ...part })
</script>

<template>
  <ListBar
    :sorts="sorts"
    :waiting="waiting"
    :sort="filter.sort"
    :on="!!filter.waiting"
    @update:sort="change({ sort: $event })"
    @update:on="change({ waiting: $event || undefined })"
  >
    <FilterChip
      v-if="stages.length"
      tight
      :label="t.pulls.filter.stage"
      :value="filter.stage"
      :options="stages"
      @pick="change({ stage: $event })"
    />
  </ListBar>
</template>
