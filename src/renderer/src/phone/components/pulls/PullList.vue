<script setup lang="ts">
/** Das Backlog: die Pull Requests der offenen Projekte, gefiltert und sortiert, darunter die Branches ohne einen. Im Kopf, wie alt der Abgleich ist. */
import { computed, useTemplateRef } from 'vue'
import AppIcon from '../../../components/ui/AppIcon.vue'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useProjectFilter } from '../../composables/use-project-filter'
import { useRemoteText } from '../../composables/use-remote-text'
import { createRow, useRowFocus } from '../../composables/use-view-focus'
import { isFiltered, looseBranches, pullGroups, pullsIn, unfiltered } from '../../pulls/pull-list'
import BranchList from './BranchList.vue'
import LoadingState from '../ui/LoadingState.vue'
import NoProject from '../ui/NoProject.vue'
import PullFilters from './PullFilters.vue'
import PullGroup from './PullGroup.vue'
import PullSync from './PullSync.vue'
import SyncButton from './SyncButton.vue'
import SyncProblems from './SyncProblems.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenHeader from '../frame/ScreenHeader.vue'
import ScreenView from '../frame/ScreenView.vue'

const { navigation, opened, backlog } = usePhone()
/**
 * Ohne `list` ist die erste noch unterwegs, mit `failed` ließ sie sich nicht lesen. `syncing`: Der Abgleich, den jemand
 * hier verlangte, läuft.
 */
const { list, failed, syncing } = backlog
const { selected } = opened
const filter = computed({ get: () => backlog.filter.value, set: backlog.choose })
const t = useRemoteText()
const messages = usePrMessages()
const { online } = useConnection()
useRowFocus(useTemplateRef('create'), () => createRow)
const { chosen, project, names } = useProjectFilter(() => [...new Set(list.value?.projects.map(({ name }) => name))])
const all = computed(() => pullsIn(list.value?.rows ?? [], project.value))
const rows = computed(() => pullsIn(all.value, '', filter.value))
/** Nach Status in Gruppen, sonst eine Liste ohne Überschrift. */
const groups = computed(() => {
  if (filter.value.sort === 'status') return pullGroups(rows.value)
  return rows.value.length ? [{ lane: undefined, rows: rows.value }] : []
})
/** Branches haben weder Stufe noch CI: Wer danach filtert, sucht keine. */
const loose = computed(() => looseBranches(list.value?.branches ?? [], project.value))
const filtered = computed(() => isFiltered(filter.value))
const branches = computed(() => (filtered.value ? [] : loose.value))
const states = computed(() => list.value?.projects.filter(({ name }) => !project.value || name === project.value) ?? [])
/** Ohne jeden Abgleich ist offen, ob es welche gibt: Dann steht nur da, was im Weg ist. */
const known = computed(() =>
  states.value.every(
    ({ syncedMs, fetchedMs, problem }) => (syncedMs ?? fetchedMs) !== undefined || problem === 'unsupported'
  )
)
/** Der Filter lässt nichts übrig, obwohl es etwas gibt. */
const hidden = computed(() => filtered.value && all.value.length + loose.value.length > 0)
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenHeader :title="t.tabs.pulls" root>
        <span v-if="chosen" class="truncate">{{ chosen }}</span>
        <PullSync v-if="list" :projects="states" />
        <template #end>
          <SyncButton v-if="list" :syncing="syncing" @click="backlog.sync" />
          <button
            ref="create"
            type="button"
            class="icon-button"
            :aria-label="t.newIdea"
            :disabled="!online"
            @click="navigation.go({ tab: 'pulls', form: true, idea: true })"
          >
            <AppIcon name="plus" />
          </button>
        </template>
      </ScreenHeader>
      <PullFilters
        v-if="list && (list.rows.length || filtered)"
        v-model:project="project"
        v-model:filter="filter"
        :rows="all"
        :projects="names"
      />
    </template>
    <ScreenContent :steady="list">
      <template v-if="list">
        <SyncProblems :projects="states" :named="names.length > 1" />
        <NoProject v-if="!list.projects.length" />
        <div v-else-if="!groups.length && hidden" class="empty">
          <p>{{ messages.pullRequests.noResults }}</p>
          <button type="button" class="button" @click="filter = unfiltered(filter)">{{ t.pulls.filter.clear }}</button>
        </div>
        <p v-else-if="!groups.length && known" class="empty">{{ t.pulls.empty }}</p>
        <PullGroup
          v-for="group in groups"
          :key="group.lane ?? ''"
          :lane="group.lane"
          :rows="group.rows"
          :selected="selected"
          @open="navigation.go({ tab: 'pulls', pull: $event })"
        />
        <BranchList v-if="branches.length" :branches="branches" :named="names.length > 1 && !project" />
      </template>
      <div v-else-if="failed" class="empty">
        <p role="alert">{{ t.pulls.unread }}</p>
        <button type="button" class="button" @click="backlog.refresh">{{ t.retry }}</button>
      </div>
      <LoadingState v-else />
    </ScreenContent>
  </ScreenView>
</template>
