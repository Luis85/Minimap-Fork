<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import AgentDirectory from './AgentDirectory.vue'
import AgentHeading from './AgentHeading.vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { agentList, recentChats, type AgentFilter } from '../../inbox/agent-chats'
import { useChatSearch } from '../../composables/use-chat-search'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenContent from '../frame/ScreenContent.vue'

import ScreenView from '../frame/ScreenView.vue'
import OpenInbox from '../inbox/OpenInbox.vue'

import AgentPortrait from './AgentPortrait.vue'
import AgentStart from './AgentStart.vue'
import AgentSessions from './AgentSessions.vue'

const { inbox, project: chosen } = usePhone()
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
const { projects, seen } = inbox
const projectId = ref('')
const project = computed(
  () =>
    projects.value.find((p) => p.id === projectId.value) ??
    projects.value.find((p) => p.name === chosen.value) ??
    (!chosen.value ? projects.value[0] : undefined)
)
const query = ref('')
const filter = ref<AgentFilter>('all')
const address = ref('')
const detail = ref<RemoteInboxRow>()
const fresh = ref(false)
const archive = ref(false)

const agent = computed(() => project.value?.contacts?.find((c) => c.address === address.value))
const rows = computed(() => (inbox.rows.value ?? []).filter((r) => !!project.value && r.projectId === project.value.id))
const people = computed(() => {
  const needle = query.value.trim().toLowerCase()
  const contacts = project.value?.contacts ?? []
  const found = needle ? contacts.filter((c) => c.name.toLowerCase().includes(needle)) : contacts
  return agentList(found, rows.value, needle ? 'all' : filter.value, seen)
})
function selectAgent(id: string) {
  query.value = ''
  address.value = id
}
const chats = computed(() => recentChats(rows.value, address.value))
const main = computed(() => chats.value.find((row) => row.primary && row.lead === address.value))
const sessions = computed(() => chats.value.filter((row) => !row.primary && !row.archived))
const {
  matches: searchResults,
  busy,
  failed
} = useChatSearch(
  () => project.value?.id,
  query,
  () => rows.value,
  () => (archive.value ? address.value : undefined)
)
function reset() {
  detail.value = undefined
  address.value = ''
  query.value = ''
  fresh.value = false
  archive.value = false
}
watchEffect((cleanup) => {
  if (!address.value && !detail.value && !query.value) return
  inbox.toDirectory.value = reset
  cleanup(() => {
    inbox.toDirectory.value = undefined
  })
})
watch(chosen, () => {
  projectId.value = ''
  reset()
})
watch(() => project.value?.id, reset)
watch(
  () => agent.value?.address,
  () => {
    if (address.value && !agent.value) reset()
  }
)
function open(row: RemoteInboxRow) {
  detail.value = row
}
function started(id: string) {
  const row = rows.value.find((r) => r.id === id)
  fresh.value = false
  if (row && !row.primary) open(row)
}
function back() {
  if (fresh.value) fresh.value = false
  else if (archive.value) {
    archive.value = false
    query.value = ''
  } else reset()
}
const subtitle = computed(() =>
  archive.value ? (agent.value?.name ?? '') : fresh.value ? words.value.fresh : (project.value?.name ?? '')
)
const screen = computed(() => (fresh.value ? 'new' : archive.value ? 'archive' : address.value))
const compact = computed(() => (!fresh.value && !archive.value ? main.value : undefined))
const notice = computed(() => (busy.value ? t.value.waits.chats : t.value.inbox.unread))
const visible = computed(() => (archive.value ? searchResults.value : sessions.value))
const description = computed(() => agent.value?.role || project.value?.name || '')
const searching = computed(() => busy.value || failed.value)
</script>
<template>
  <OpenInbox v-if="detail" :key="detail.id" :conversation="detail" @back="detail = undefined" />
  <OpenInbox v-else-if="agent && compact" :key="'compact-' + compact.id" :conversation="compact" compact @back="back">
    <template #heading>
      <AgentHeading :agent="agent" :note="description" @back="back" />
    </template>
    <template #sessions>
      <AgentSessions
        :address="address"
        :rows="sessions"
        :seen="seen"
        :archive="false"
        @archives="archive = true"
        @start="fresh = true"
        @open="open"
      />
    </template>
    <template #history
      ><div class="flex items-center justify-between">
        <strong>{{ words.main }}</strong><UButton variant="ghost" @click="open(compact)">{{ words.history }}</UButton>
      </div></template
    >
    <template #destination
      ><p class="mx-4 my-1 truncate text-sm text-muted">{{ words.main }} · {{ agent.name }}</p></template
    >
  </OpenInbox>
  <ScreenView v-else-if="agent && project" :key="screen">
    <template #header>
      <AgentHeading :agent="agent" :archive="archive" :note="subtitle" @back="back" />
      <input
        v-if="archive"
        v-model="query"
        type="search"
        maxlength="160"
        class="mx-4 min-w-0 min-h-11 rounded-xl bg-elevated px-3 text-base"
        :placeholder="words.search"
        :aria-label="words.search"
      />
    </template>
    <ScreenContent>
      <p v-if="searching" role="status" class="text-sm text-muted">{{ notice }}</p>
      <div v-if="fresh" class="grid justify-items-center gap-2 py-8 text-center">
        <AgentPortrait :address="address" :name="agent.name" />
        <strong>{{ agent.name }}</strong><span class="text-sm text-muted">{{ words.knowledge }}</span>
      </div>
      <AgentSessions
        v-else
        :address="address"
        :rows="visible"
        :seen="seen"
        :archive="archive"
        @archives="archive = true"
        @start="fresh = true"
        @open="open"
      />
    </ScreenContent>
    <template #footer
      ><AgentStart
        v-if="!archive"
        :key="project.id + address + String(fresh)"
        :project="project"
        :contact="agent"
        :primary="!fresh"
        @started="started"
    /></template>
  </ScreenView>
  <AgentDirectory
    v-else
    v-model:project-id="projectId"
    v-model:query="query"
    v-model:filter="filter"
    :project="project"
    :people="people"
    :search-results="searchResults"
    :busy="busy"
    :failed="failed"
    @pick="selectAgent"
    @open="open"
  />
</template>
