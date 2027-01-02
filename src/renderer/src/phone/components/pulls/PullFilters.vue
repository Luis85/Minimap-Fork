<script setup lang="ts">
/** Ansicht, Sortierung, Schalter und Stufe über dem Backlog. Zur Wahl stehen die Stufen, die in der Liste vorkommen, und Erledigtes. */
import { Flag, Gift, GitPullRequest, Map } from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import { isDone, type PullFilter } from '../../pulls/pull-list'
import { treeSorts } from '../../tree-list'
import FilterChip from '../ui/FilterChip.vue'
import ListBar from '../ui/ListBar.vue'

const props = defineProps<{
  /** Die Pull Requests des gewählten Projekts, ungefiltert. */
  rows: RemotePull[]
  /** So viele dich in der Ansicht brauchen, die gerade gilt: Arbeit oder Features. */
  waiting: number
}>()
const filter = defineModel<PullFilter>('filter', { required: true })
const t = useRemoteText()
const messages = usePrMessages()

const views = computed(() => {
  const { work, features, roadmap } = t.value.pulls.views
  return [
    { value: 'work' as const, name: work },
    { value: 'features' as const, name: features },
    { value: 'roadmap' as const, name: roadmap }
  ]
})
/** „Nach Aufbau“ gibt es für Features nicht. */
const sorts = computed(() => {
  const view = filter.value.view
  if (view === 'roadmap') return []
  return (view === 'features' ? (['activity', 'own'] as const) : treeSorts).map((value) => ({
    value,
    name: t.value.pulls.sorts[value]
  }))
})
const viewIcons = { work: GitPullRequest, features: Gift, roadmap: Map }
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
    :waiting="isDone(filter) ? 0 : waiting"
    :sort="filter.view && filter.sort !== 'own' ? 'activity' : filter.sort"
    :on="!!filter.waiting"
    @update:sort="change({ sort: $event })"
    @update:on="change({ waiting: $event || undefined })"
  >
    <template #first>
      <FilterChip
        always
        named
        :label="t.pulls.views.name"
        :value="filter.view ?? 'work'"
        :options="views"
        @pick="change({ view: $event === 'work' ? undefined : $event })"
      >
        <template #icon><component :is="viewIcons[filter.view ?? 'work']" :size="16" aria-hidden="true" /></template>
      </FilterChip>
    </template>
    <FilterChip
      v-if="!filter.view"
      :label="t.pulls.filter.stage"
      :value="filter.stage"
      :options="stages"
      @pick="change($event === 'done' ? { stage: $event, waiting: undefined } : { stage: $event })"
    >
      <template #icon><Flag :size="16" aria-hidden="true" /></template>
    </FilterChip>
  </ListBar>
</template>
