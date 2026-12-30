<script setup lang="ts">
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import UButton from '@nuxt/ui/components/Button.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import AgentSessions from './AgentSessions.vue'
import { usePhone } from '../../composables/use-phone'
import type { agentList, AgentFilter, ChatProject } from '../../inbox/agent-chats'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import AgentRows from './AgentRows.vue'
const projectId = defineModel<string>('projectId', { required: true })
const query = defineModel<string>('query', { required: true })
const filter = defineModel<AgentFilter>('filter', { required: true })
const { projects, seen } = usePhone().inbox
const props = defineProps<{
  project: ChatProject | undefined
  people: ReturnType<typeof agentList>
  busy: boolean
  failed: boolean
  searchResults: RemoteInboxRow[]
}>()
defineEmits<{ pick: [address: string]; open: [row: RemoteInboxRow] }>()
const results = computed(() => query.value && (props.searchResults.length || (!props.people.length && !props.busy)))
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
const notice = computed(() => {
  if (props.busy) return t.value.waits.chats
  if (props.failed) return t.value.inbox.unread
  return ''
})
const title = computed(() => props.project?.name || words.value.agents)
const chooseProject = computed(() => projects.value.length > 1 || !props.project)
const empty = computed(() => !query.value && !props.people.length)
</script>
<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="title" root><span v-if="project">{{ words.agents }}</span></ScreenTop>
      <select
        v-if="chooseProject"
        v-model="projectId"
        class="mx-4 min-w-0 min-h-11 rounded-xl bg-elevated px-3"
        :aria-label="t.project"
      >
        <option value="" disabled>{{ project?.name ?? t.project }}</option>
        <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
      <input
        v-model="query"
        type="search"
        maxlength="160"
        class="mx-4 min-w-0 min-h-11 rounded-xl bg-elevated px-3 text-base"
        :placeholder="words.search"
        :aria-label="words.search"
      />
      <div v-if="!query" class="flex px-3">
        <UButton
          v-for="key in ['all', 'unread', 'questions'] as const"
          :key="key"
          class="min-w-0 flex-1 justify-center text-sm whitespace-normal"
          variant="ghost"
          :color="filter === key ? 'primary' : 'neutral'"
          :aria-pressed="filter === key"
          @click="filter = key"
          >{{ words[key] }}</UButton
        >
      </div>
    </template>
    <ScreenContent>
      <p v-if="notice" role="status" class="text-sm text-muted">{{ notice }}</p>

      <p v-if="empty" class="text-muted">{{ words.empty }}</p>
      <AgentRows :people="people" @pick="$emit('pick', $event)" />
      <AgentSessions v-if="results" :rows="searchResults" :archive="false" :seen="seen" @open="$emit('open', $event)" />
    </ScreenContent>
  </ScreenView>
</template>
