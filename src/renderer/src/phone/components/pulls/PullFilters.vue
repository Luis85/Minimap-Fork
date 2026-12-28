<script setup lang="ts">
/** Filter und Sortierung über dem Backlog, in einer Zeile, die seitlich rollt. Zur Wahl steht nur, was in der Liste vorkommt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ArrowDownUp, X } from '@lucide/vue'
import { computed } from 'vue'
import { pullNeedsYou, type RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import { isFiltered, laneOf, pullGroups, pullSorts, unfiltered, type PullFilter } from '../../pulls/pull-list'
import FilterChip from '../ui/FilterChip.vue'

const props = defineProps<{
  /** Die Pull Requests des gewählten Projekts, ungefiltert. */
  rows: RemotePull[]
}>()
const filter = defineModel<PullFilter>('filter', { required: true })
const t = useRemoteText()
const messages = usePrMessages()

/** Was vorkommt, und was gewählt ist, auch wenn es inzwischen nicht mehr vorkommt. */
function present<Value extends string>(values: (Value | null | undefined)[], chosen: Value | undefined): Value[] {
  return [...new Set([...values, chosen])].filter((value) => !!value) as Value[]
}
const lanes = computed(() => {
  const counts = new Map(pullGroups(props.rows).map(({ lane, rows }) => [lane, rows.length]))
  return present(props.rows.map(laneOf), filter.value.lane)
    .toSorted((a, b) => order(a) - order(b))
    .map((value) => ({ value, name: `${t.value.pulls.lanes[value]} · ${counts.get(value) ?? 0}` }))
})
const order = (lane: string): number => Object.keys(t.value.pulls.lanes).indexOf(lane)
const stages = computed(() => {
  const found = present(
    props.rows.map(({ stage }) => stage),
    filter.value.stage
  )
  const words = Object.entries(messages.value.pullRequests.stages)
  return words.flatMap(([stage, name]) => found.filter((value) => value === stage).map((value) => ({ value, name })))
})
const checks = computed(() =>
  present(
    props.rows.map(({ ci }) => ci),
    filter.value.ci
  ).map((value) => ({ value, name: t.value.pulls.ci[value] }))
)
const sorts = computed(() => pullSorts.map((value) => ({ value, name: t.value.pulls.sorts[value] })))
const waiting = computed(() => props.rows.filter(pullNeedsYou).length)
const narrowed = computed(() => isFiltered(filter.value))
const change = (part: Partial<PullFilter>): void => void (filter.value = { ...filter.value, ...part })
const clear = (): void => void (filter.value = unfiltered(filter.value))
</script>

<template>
  <div class="chips" role="group" :aria-label="t.pulls.filter.name">
    <FilterChip
      :label="t.pulls.filter.sort"
      :value="filter.sort"
      :options="sorts"
      always
      @pick="change({ sort: $event ?? 'status' })"
    >
      <template #icon><ArrowDownUp :size="16" aria-hidden="true" /></template>
    </FilterChip>
    <UButton
      v-if="waiting"
      class="h-11 flex-none rounded-full px-4 text-[15px] whitespace-nowrap"
      :color="filter.waiting ? 'primary' : 'neutral'"
      :variant="filter.waiting ? 'subtle' : 'outline'"
      :aria-pressed="!!filter.waiting"
      @click="change({ waiting: filter.waiting ? undefined : true })"
      >{{ t.pulls.lanes.question }} · {{ waiting }}</UButton
    >
    <FilterChip
      v-if="lanes.length"
      :label="t.pulls.filter.lane"
      :value="filter.lane"
      :options="lanes"
      @pick="change({ lane: $event })"
    />
    <FilterChip
      v-if="stages.length"
      :label="t.pulls.filter.stage"
      :value="filter.stage"
      :options="stages"
      @pick="change({ stage: $event })"
    />
    <FilterChip
      v-if="checks.length"
      :label="t.pulls.filter.ci"
      :value="filter.ci"
      :options="checks"
      @pick="change({ ci: $event })"
    />
    <!-- Am Ende, damit die Filter stehen bleiben, und immer im Bild: Was darunter durchrollt, endet vor dem Knopf. -->
    <span v-if="narrowed" class="sticky -right-4 -mr-4 -ml-2 flex flex-none bg-default pr-4 pl-2">
      <UButton
        class="rounded-full"
        :icon="X"
        color="neutral"
        variant="outline"
        square
        :aria-label="t.pulls.filter.clear"
        @click="clear"
      />
    </span>
  </div>
</template>
