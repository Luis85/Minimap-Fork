<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import AgentDirectory from './AgentDirectory.vue'
import AgentHeading from './AgentHeading.vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { recentChats, type AgentFilter } from '../../inbox/agent-chats'
import AgentSearch from './AgentSearch.vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenContent from '../frame/ScreenContent.vue'

import ScreenView from '../frame/ScreenView.vue'
import OpenAgent from '../agents/OpenAgent.vue'
import OpenInbox from '../inbox/OpenInbox.vue'

import AgentPortrait from './AgentPortrait.vue'
import AgentStart from './AgentStart.vue'
import AgentSessions from './AgentSessions.vue'
import AttachedSessions from './AttachedSessions.vue'

const { inbox, owners, project: chosen } = usePhone()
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
const filter = ref<AgentFilter>('all')
const address = ref('')
const detail = ref<RemoteInboxRow>()
const fresh = ref(false)
const archive = ref(false)
const editing = ref<string>()
function create() {
  editing.value = ''
}
function created(id: string) {
  editing.value = id
  void inbox.refresh()
}
const editor = computed(() =>
  project.value && editing.value !== undefined
    ? { project: project.value.id, ...(editing.value && { id: editing.value }) }
    : undefined
)
function showProfile() {
  if (agent.value) editing.value = agent.value.address.replace(/^agent:/u, '')
}
function closeProfile() {
  editing.value = undefined
  void inbox.refresh()
}

const agent = computed(() => project.value?.contacts?.find((c) => c.address === address.value))
const rows = computed(() => (inbox.rows.value ?? []).filter((r) => !!project.value && r.projectId === project.value.id))
function selectAgent(id: string) {
  address.value = id
}
const chats = computed(() => recentChats(rows.value, address.value))
const main = computed(() => chats.value.find((row) => row.primary && row.lead === address.value))
const sessions = computed(() => chats.value.filter((row) => !row.primary && !row.archived))
/** Bestehende Sessions, die jemand an ihn hängte (535). */
const attached = computed(() =>
  project.value && agent.value ? owners.treesWith(project.value, agent.value.address) : []
)
function reset() {
  editing.value = undefined
  detail.value = undefined
  address.value = ''
  fresh.value = false
  archive.value = false
}
watchEffect((cleanup) => {
  if (!address.value && !detail.value && !editor.value) return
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
  if (row?.primary && row.lead) selectAgent(row.lead)
  else if (row) open(row)
}
function back() {
  if (fresh.value) fresh.value = false
  else if (archive.value) {
    archive.value = false
  } else reset()
}
const subtitle = computed(() =>
  archive.value ? (agent.value?.name ?? '') : fresh.value ? words.value.fresh : (project.value?.name ?? '')
)
const screen = computed(() => (fresh.value ? 'new' : archive.value ? 'archive' : address.value))
const compact = computed(() => (!fresh.value && !archive.value ? main.value : undefined))
const visible = computed(() => (archive.value ? chats.value.filter((r) => r.archived) : sessions.value))
const description = computed(() => agent.value?.role || project.value?.name || '')
</script>
<template>
  <OpenAgent
    v-if="editor"
    :key="editor.id ?? editor.project"
    :from-chat="editor"
    @created="created"
    @back="closeProfile"
  />
  <OpenInbox v-else-if="detail" :key="detail.id" :conversation="detail" @back="detail = undefined" />
  <OpenInbox v-else-if="agent && compact" :key="'compact-' + compact.id" :conversation="compact" compact @back="back">
    <template #heading="{ row }">
      <AgentHeading :agent="agent" @profile="showProfile" :row="row" :note="description" @back="back" />
    </template>
    <template #sessions>
      <AgentSessions
        :address="address"
        :rows="sessions"
        :seen="seen"
        :archive="false"
        :attached="attached.length"
        @archives="archive = true"
        @start="fresh = true"
        @open="open"
      />
      <AttachedSessions v-if="project" :project="project" :agent="agent" :trees="attached" />
    </template>
    <template #history
      ><div class="flex items-center justify-between">
        <h2 class="m-0 text-base font-semibold">{{ words.main }}</h2>
        <UButton variant="ghost" @click="open(compact)">{{ words.history }}</UButton>
      </div></template
    >
  </OpenInbox>
  <ScreenView v-else-if="agent && project" :key="screen">
    <template #header>
      <AgentHeading :agent="agent" @profile="showProfile" :archive="archive" :note="subtitle" @back="back">
        <AgentSearch v-if="archive" :project="project" :rows="rows" :archive="address" @open="open" />
      </AgentHeading>
    </template>
    <ScreenContent>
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
        :attached="archive ? 0 : attached.length"
        @archives="archive = true"
        @start="fresh = true"
        @open="open"
      />
      <AttachedSessions v-if="!fresh && !archive" :project="project" :agent="agent" :trees="attached" />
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
    v-model:filter="filter"
    :project="project"
    :rows="rows"
    @create="create"
    @pick="selectAgent"
    @open="open"
    @started="started"
  />
</template>
