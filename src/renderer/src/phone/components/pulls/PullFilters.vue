<script setup lang="ts">
/** Sortierung, Schalter und Stufe über dem Backlog. Zur Wahl stehen die Stufen, die in der Liste vorkommen, und Erledigtes. */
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
/** Unter „Erledigt“ wartet nichts; der Schalter fehlt dort. */
const waiting = computed(() => (filter.value.stage === 'done' ? 0 : props.rows.filter(pullNeedsYou).length))
/** Was vorkommt, und was gewählt ist, auch wenn es inzwischen nicht mehr vorkommt. */
const stages = computed(() => {
  const found = new Set<string | null | undefined>([...props.rows.map(({ stage }) => stage), filter.value.stage])
  const words = Object.entries(messages.value.pullRequests.stages) as [NonNullable<RemotePull['stage']>, string][]
  const open = words.flatMap(([value, name]) => (found.has(value) ? [{ value, name }] : []))
  return [...open, { value: 'done' as const, name: t.value.pulls.filter.done }]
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
      tight
      :label="t.pulls.filter.stage"
      :value="filter.stage"
      :options="stages"
      @pick="change($event === 'done' ? { stage: $event, waiting: undefined } : { stage: $event })"
    />
  </ListBar>
</template>
