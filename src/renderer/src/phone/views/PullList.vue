<script setup lang="ts">
/** Das Backlog: die Pull Requests der offenen Projekte nach Geschehen, darunter die Branches ohne einen, und wie alt der Abgleich ist. */
import { computed } from 'vue'
import type { RemotePull, RemotePullList } from '../../../../shared/remote/pulls'
import { useProjectFilter } from '../composables/use-project-filter'
import { useRemoteText } from '../composables/use-remote-text'
import { looseBranches, pullGroups } from '../pull-list'
import BranchList from './BranchList.vue'
import LoadingState from './LoadingState.vue'
import ProjectFilter from './ProjectFilter.vue'
import PullGroup from './PullGroup.vue'
import PullSync from './PullSync.vue'
import SyncProblems from './SyncProblems.vue'

/** Ohne `list` ist die erste noch unterwegs, mit `failed` ließ sie sich nicht lesen. */
const props = defineProps<{
  list: RemotePullList | undefined
  failed: boolean
  /** Der Abgleich, den jemand hier verlangte, läuft. */
  syncing: boolean
  selected: string | undefined
}>()
defineEmits<{ open: [pull: RemotePull]; retry: []; sync: [] }>()
const chosen = defineModel<string>('project', { required: true })
const t = useRemoteText()
const names = computed(() => [...new Set(props.list?.projects.map(({ name }) => name))])
const project = useProjectFilter(() => names.value, chosen)
const groups = computed(() => pullGroups(props.list?.rows ?? [], project.value))
const branches = computed(() => looseBranches(props.list?.branches ?? [], project.value))
const states = computed(() => props.list?.projects.filter(({ name }) => !project.value || name === project.value) ?? [])
/** Ohne jeden Abgleich ist offen, ob es welche gibt: Dann steht nur da, was im Weg ist. */
const known = computed(() =>
  states.value.every(
    ({ syncedMs, fetchedMs, problem }) => (syncedMs ?? fetchedMs) !== undefined || problem === 'unsupported'
  )
)
</script>

<template>
  <header class="top">
    <h1 class="visually-hidden" tabindex="-1">{{ t.tabs.pulls }}</h1>
    <template v-if="list">
      <ProjectFilter v-model="project" :projects="names" />
      <PullSync :projects="states" :syncing="syncing" @sync="$emit('sync')" />
    </template>
  </header>
  <div class="scroll">
    <template v-if="list">
      <SyncProblems :projects="states" :named="names.length > 1" />
      <p v-if="!groups.length && known" class="empty">{{ list.projects.length ? t.pulls.empty : t.noProject }}</p>
      <PullGroup
        v-for="group in groups"
        :key="group.lane"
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
