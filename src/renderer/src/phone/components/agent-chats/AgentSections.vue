<script setup lang="ts">
import { computed } from 'vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { agentList, groupChats, type AgentFilter, type ChatProject } from '../../inbox/agent-chats'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import AgentRows from './AgentRows.vue'
import AgentSessions from './AgentSessions.vue'
import GroupTitle from '../ui/GroupTitle.vue'
const props = defineProps<{ project: ChatProject; rows: RemoteInboxRow[]; filter: AgentFilter }>()
defineEmits<{ pick: [address: string]; open: [row: RemoteInboxRow] }>()
const { seen, placement } = usePhone().inbox
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
const fallback = computed(() => (props.project.contacts?.length ? words.value.empty : t.value.agents.empty))
const empty = computed(
  () => ({ questions: words.value.noQuestions, unread: words.value.allRead, all: fallback.value })[props.filter]
)
const agents = computed(() => agentList(props.project.contacts ?? [], props.rows, props.filter, seen))
const lists = computed(() => {
  const people = agents.value
  const chats = groupChats(props.rows, props.filter, seen)
  const place = (id: string) => placement(props.project.id, id)
  return [
    {
      title: t.value.chats.favorites,
      people: people.filter((p) => place(p.contact.address) === 'favorite'),
      rows: chats.filter((row) => place(row.id) === 'favorite')
    },
    { title: words.value.groups, people: [], rows: chats.filter((row) => !place(row.id)) },
    { title: words.value.everyone, people: people.filter((p) => !place(p.contact.address)), rows: [] }
  ].filter((list) => list.people.length || list.rows.length)
})
const hidden = computed(() => agents.value.filter((p) => placement(props.project.id, p.contact.address) === 'hidden'))
</script>
<template>
  <p v-if="!lists.length && !hidden.length" class="text-muted">{{ empty }}</p>
  <section v-for="list in lists" :key="list.title" :aria-label="list.title">
    <GroupTitle>{{ list.title }}</GroupTitle>
    <AgentRows :people="list.people" :project="project.id" @pick="$emit('pick', $event)" />
    <AgentSessions
      v-if="list.rows.length"
      :rows="list.rows"
      :project="project.id"
      :seen="seen"
      :archive="false"
      @open="$emit('open', $event)"
    />
  </section>
  <details v-if="hidden.length" class="mt-2">
    <summary class="min-h-11 cursor-pointer px-3 py-3 text-sm font-semibold text-muted">
      {{ words.hidden }} · {{ hidden.length }}
    </summary>
    <AgentRows :people="hidden" :project="project.id" @pick="$emit('pick', $event)" />
  </details>
</template>
