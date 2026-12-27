<script setup lang="ts">
/** Das Backlog: die Pull Requests der offenen Projekte, gefiltert und sortiert, darunter die Branches ohne einen. Darüber, wie alt der Abgleich ist. */
import UButton from '@nuxt/ui/components/Button.vue'
import { GitPullRequest, Lightbulb } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import { pullNeedsYou } from '../../../../../shared/remote/pulls'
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
import ViewEmpty from '../ui/ViewEmpty.vue'
import PullFilters from './PullFilters.vue'
import PullGroup from './PullGroup.vue'
import PullSync from './PullSync.vue'
import SyncProblems from './SyncProblems.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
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
const create = useTemplateRef<{ $el: HTMLElement }>('create')
useRowFocus(
  computed(() => create.value?.$el ?? null),
  () => createRow
)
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
/** Was in anderen Projekten auf dich wartet; die Zahl am Reiter zählt es mit. */
const elsewhere = computed(
  () =>
    (list.value?.rows ?? []).filter((pull) => project.value && pull.project !== project.value && pullNeedsYou(pull))
      .length
)
/** Der Filter lässt nichts übrig, obwohl es etwas gibt. */
const hidden = computed(() => filtered.value && all.value.length + loose.value.length > 0)
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="chosen || t.allProjects" root>
        <span>{{ t.tabs.pulls }}</span>
        <span v-if="elsewhere" class="truncate font-semibold text-warning">{{ t.elsewhere(elsewhere) }}</span>
        <template #end>
          <UButton
            ref="create"
            :icon="Lightbulb"
            color="neutral"
            variant="ghost"
            :disabled="!online"
            @click="navigation.go({ tab: 'pulls', form: true, idea: true })"
            >{{ t.newIdea }}</UButton
          >
        </template>
      </ScreenTop>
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
        <PullSync :projects="states" :syncing="syncing" @sync="backlog.sync" />
        <SyncProblems :projects="states" :named="names.length > 1" />
        <NoProject v-if="!list.projects.length" />
        <ViewEmpty v-else-if="!groups.length && hidden" :icon="GitPullRequest" :title="messages.pullRequests.noResults">
          <UButton color="neutral" variant="outline" @click="filter = unfiltered(filter)">{{
            t.pulls.filter.clear
          }}</UButton>
        </ViewEmpty>
        <ViewEmpty v-else-if="!groups.length && known" :icon="GitPullRequest" :title="t.pulls.empty" />
        <PullGroup
          v-for="group in groups"
          :key="group.lane ?? ''"
          :lane="group.lane"
          :rows="group.rows"
          :within="project"
          :selected="selected"
          @open="navigation.go({ tab: 'pulls', pull: $event })"
        />
        <BranchList v-if="branches.length" :branches="branches" :named="names.length > 1 && !project" />
      </template>
      <ViewEmpty v-else-if="failed" role="alert" :icon="GitPullRequest" :title="t.pulls.unread">
        <UButton color="neutral" variant="outline" @click="backlog.refresh">{{ t.retry }}</UButton>
      </ViewEmpty>
      <LoadingState v-else />
    </ScreenContent>
  </ScreenView>
</template>
