<script setup lang="ts">
/** Woran ein Agent arbeitet: seine Unterhaltungen und darunter die Sessions, die jemand an ihn hängte (remote-control/535). */
import { computed } from 'vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { usePhone } from '../../composables/use-phone'
import type { ChatProject } from '../../inbox/agent-chats'
import AgentSessions from './AgentSessions.vue'
import AttachedSessions from './AttachedSessions.vue'

const props = defineProps<{
  /** Fehlt, solange die Liste der Projekte fehlt. */
  project: ChatProject | undefined
  agent: InboxContact
  rows: RemoteInboxRow[]
  /** Das Archiv zeigt nur Unterhaltungen. */
  archive: boolean
}>()
defineEmits<{ open: [row: RemoteInboxRow]; start: []; archives: [] }>()
const { inbox, owners } = usePhone()
const place = computed(() => (props.archive ? undefined : props.project))
const trees = computed(() => (place.value ? owners.treesWith(place.value, props.agent.address) : []))
</script>

<template>
  <AgentSessions
    :address="agent.address"
    :rows="rows"
    :seen="inbox.seen"
    :archive="archive"
    :attached="trees.length"
    @archives="$emit('archives')"
    @start="$emit('start')"
    @open="$emit('open', $event)"
  />
  <AttachedSessions v-if="place" :project="place" :agent="agent" :trees="trees" />
</template>
