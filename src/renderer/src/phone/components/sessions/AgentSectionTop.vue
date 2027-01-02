<script setup lang="ts">
/** Der Kopf eines Abschnitts nach Agent: sein Name, wie viele es sind, und die Gespräche, die er leitet (remote-control/535). */
import { computed } from 'vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import type { AgentSection } from '../../sessions/owned-sessions'
import AgentSessions from '../agent-chats/AgentSessions.vue'
import GroupTitle from '../ui/GroupTitle.vue'

const props = defineProps<{ section: AgentSection }>()
defineEmits<{ open: [row: RemoteInboxRow] }>()
const { inbox } = usePhone()
const t = useRemoteText()
const title = computed(() => {
  const { name, items, group } = props.section
  return (name ?? t.value.chats.unassigned) + ' · ' + (items.length + (group?.trees.length ?? 0))
})
</script>

<template>
  <section class="-mx-2">
    <GroupTitle class="wrap-anywhere">{{ title }}</GroupTitle>
    <AgentSessions
      v-if="section.items.length"
      :rows="section.items"
      :seen="inbox.seen"
      :archive="false"
      @open="$emit('open', $event)"
    />
  </section>
</template>
