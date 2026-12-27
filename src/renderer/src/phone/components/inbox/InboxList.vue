<script setup lang="ts">
/** Die Inbox: Unterhaltungen mit Agenten, zuerst, was dich braucht. Das Archiv steht nur zur Wahl, wenn etwas darin liegt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Archive, Inbox } from '@lucide/vue'
import { computed, ref } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useProjectFilter } from '../../composables/use-project-filter'
import { useRemoteText } from '../../composables/use-remote-text'
import { inboxGroups, needsYou } from '../../inbox/inbox-list'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import FilterChip from '../ui/FilterChip.vue'
import ProjectFilter from '../ui/ProjectFilter.vue'
import GroupTitle from '../ui/GroupTitle.vue'
import NoProject from '../ui/NoProject.vue'
import LoadingState from '../ui/LoadingState.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import InboxRow from './InboxRow.vue'

const { navigation, opened, inbox } = usePhone()
const { list, failed } = inbox
const { selected } = opened
const t = useRemoteText()
const { chosen, project, names } = useProjectFilter(() => [...new Set(list.value?.projects.map(({ name }) => name))])
const own = computed(() => (list.value?.rows ?? []).filter((row) => !project.value || row.project === project.value))
/** Was in anderen Projekten auf dich wartet; die Zahl am Reiter zählt es mit. */
const elsewhere = computed(
  () => (list.value?.rows ?? []).filter((row) => project.value && row.project !== project.value && needsYou(row)).length
)
const hasArchive = computed(() => own.value.some(({ archived }) => archived))
const shelf = ref<'open' | 'archive'>('open')
/** Wurde das Letzte zurückgeholt, gibt es kein Archiv mehr anzusehen. */
const archive = computed(() => shelf.value === 'archive' && hasArchive.value)
const shelves = computed(() => [
  { value: 'open' as const, name: t.value.inbox.chats },
  { value: 'archive' as const, name: t.value.inbox.archive }
])
const groups = computed(() => inboxGroups(own.value, archive.value))
const words = computed(() => ({
  needsYou: t.value.inbox.needsYou,
  chats: t.value.inbox.chats,
  archived: t.value.inbox.archive
}))
const projects = computed(() =>
  (list.value?.projects ?? []).filter(({ name }) => !project.value || name === project.value)
)
const unread = computed(() => projects.value.filter(({ contacts }) => !contacts))
const reachable = computed(() => projects.value.some(({ contacts }) => contacts?.length))
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="chosen || t.allProjects" root>
        <span>{{ t.tabs.inbox }}</span>
        <span v-if="elsewhere" class="truncate font-semibold text-warning">{{ t.elsewhere(elsewhere) }}</span>
      </ScreenTop>
      <div v-if="names.length > 1 || hasArchive" class="chips" role="group" :aria-label="t.pulls.filter.name">
        <FilterChip
          v-if="hasArchive"
          :label="t.inbox.archive"
          :value="archive ? 'archive' : 'open'"
          :options="shelves"
          always
          @pick="shelf = $event ?? 'open'"
        >
          <template #icon><Archive :size="16" aria-hidden="true" /></template>
        </FilterChip>
        <ProjectFilter v-model="project" :projects="names" />
      </div>
    </template>
    <ScreenContent>
      <LoadingState v-if="!list" :failed="failed" @retry="inbox.refresh" />
      <template v-else>
        <p v-for="{ id, name } in unread" :key="id" class="m-0 py-2 text-sm text-warning" role="status">
          {{ names.length > 1 ? `${name}: ${t.inbox.unread}` : t.inbox.unread }}
        </p>
        <section v-for="group in groups" :key="group.kind" class="-mx-2">
          <GroupTitle :class="{ 'text-warning': group.kind === 'needsYou' }"
            >{{ words[group.kind] }} · {{ group.rows.length }}</GroupTitle
          >
          <ul class="m-0 list-none p-0">
            <li v-for="row in group.rows" :key="row.id">
              <InboxRow
                :row="row"
                :aria-current="row.id === selected || undefined"
                :named="names.length > 1 && !project"
                @click="navigation.openInbox(row)"
              />
            </li>
          </ul>
        </section>
        <NoProject v-if="!groups.length && !projects.length" />
        <ViewEmpty
          v-else-if="!groups.length && !unread.length"
          :icon="Inbox"
          :title="reachable ? t.inbox.empty : t.inbox.noAgent"
        >
          <UButton v-if="!reachable" color="neutral" variant="outline" @click="navigation.openAgents()">{{
            t.agents.title
          }}</UButton>
        </ViewEmpty>
      </template>
    </ScreenContent>
  </ScreenView>
</template>
