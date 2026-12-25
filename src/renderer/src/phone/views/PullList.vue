<script setup lang="ts">
/** Das Backlog: die Pull Requests der offenen Projekte, gefiltert und sortiert, darunter die Branches ohne einen. Im Kopf, wie alt der Abgleich ist. */
import { RefreshCw } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import type { RemotePull, RemotePullList } from '../../../../shared/remote/pulls'
import AppIcon from '../../components/ui/AppIcon.vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useConnection } from '../composables/use-connection'
import { useProjectFilter } from '../composables/use-project-filter'
import { useRemoteText } from '../composables/use-remote-text'
import { createRow, useRowFocus } from '../composables/use-view-focus'
import { looseBranches, pullGroups, pullsIn, type PullFilter } from '../pull-list'
import BranchList from './BranchList.vue'
import LoadingState from './LoadingState.vue'
import PullFilters from './PullFilters.vue'
import PullGroup from './PullGroup.vue'
import PullSync from './PullSync.vue'
import SyncProblems from './SyncProblems.vue'
import ViewHeader from './ViewHeader.vue'

/** Ohne `list` ist die erste noch unterwegs, mit `failed` ließ sie sich nicht lesen. */
const props = defineProps<{
  list: RemotePullList | undefined
  failed: boolean
  /** Der Abgleich, den jemand hier verlangte, läuft. */
  syncing: boolean
  selected: string | undefined
}>()
defineEmits<{ open: [pull: RemotePull]; retry: []; sync: []; create: [] }>()
const chosen = defineModel<string>('project', { required: true })
const filter = defineModel<PullFilter>('filter', { required: true })
const t = useRemoteText()
const messages = usePrMessages()
const { online } = useConnection()
useRowFocus(useTemplateRef('create'), () => createRow)
const names = computed(() => [...new Set(props.list?.projects.map(({ name }) => name))])
const project = useProjectFilter(() => names.value, chosen)
const all = computed(() => pullsIn(props.list?.rows ?? [], project.value))
const rows = computed(() => pullsIn(all.value, '', filter.value))
/** Nach Status in Gruppen, sonst eine Liste ohne Überschrift. */
const groups = computed(() => {
  if (filter.value.sort === 'status') return pullGroups(rows.value)
  return rows.value.length ? [{ lane: undefined, rows: rows.value }] : []
})
/** Branches haben weder Stufe noch CI: Wer danach filtert, sucht keine. */
const branches = computed(() => {
  const { lane, stage, ci } = filter.value
  return lane || stage || ci ? [] : looseBranches(props.list?.branches ?? [], project.value)
})
const states = computed(() => props.list?.projects.filter(({ name }) => !project.value || name === project.value) ?? [])
/** Ohne jeden Abgleich ist offen, ob es welche gibt: Dann steht nur da, was im Weg ist. */
const known = computed(() =>
  states.value.every(
    ({ syncedMs, fetchedMs, problem }) => (syncedMs ?? fetchedMs) !== undefined || problem === 'unsupported'
  )
)
const nothing = computed(() => {
  if (all.value.length) return messages.value.pullRequests.noResults
  return props.list?.projects.length ? t.value.pulls.empty : t.value.noProject
})
</script>

<template>
  <ViewHeader :title="t.tabs.pulls" root>
    <PullSync v-if="list" :projects="states" />
    <template #end>
      <button
        v-if="list"
        type="button"
        class="icon-button"
        :aria-label="messages.pullRequests.sync(undefined)"
        :aria-busy="syncing"
        :disabled="syncing || !online"
        @click="$emit('sync')"
      >
        <RefreshCw :size="18" :class="{ turning: syncing }" aria-hidden="true" />
      </button>
      <button
        ref="create"
        type="button"
        class="icon-button"
        :aria-label="t.newIdea"
        :disabled="!online"
        @click="$emit('create')"
      >
        <AppIcon name="plus" />
      </button>
    </template>
  </ViewHeader>
  <PullFilters
    v-if="list?.rows.length"
    v-model:project="project"
    v-model:filter="filter"
    :rows="all"
    :projects="names"
  />
  <div class="scroll">
    <template v-if="list">
      <SyncProblems :projects="states" :named="names.length > 1" />
      <p v-if="!groups.length && known" class="empty">{{ nothing }}</p>
      <PullGroup
        v-for="group in groups"
        :key="group.lane ?? ''"
        :lane="group.lane"
        :rows="group.rows"
        :selected="selected"
        @open="$emit('open', $event)"
      />
      <BranchList v-if="branches.length" :branches="branches" :named="names.length > 1 && !project" />
    </template>
    <div v-else-if="failed" class="empty">
      <p role="alert">{{ t.pulls.unread }}</p>
      <button type="button" class="button" @click="$emit('retry')">{{ t.retry }}</button>
    </div>
    <LoadingState v-else />
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .turning {
    animation: turn 1s linear infinite;
  }
}

@keyframes turn {
  to {
    transform: rotate(360deg);
  }
}
</style>
