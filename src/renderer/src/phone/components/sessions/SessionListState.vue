<script setup lang="ts">
/** Laden, Wiederholen und der Weg zu vorhandenen Agentenchats, wenn der Baum leer ist. */
import { computed } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import type { ChatOrder } from '../../sessions/session-groups'
import UButton from '@nuxt/ui/components/Button.vue'
import { MessageCircle } from '@lucide/vue'
import LoadingState from '../ui/LoadingState.vue'
import StaleNotice from '../ui/StaleNotice.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
defineProps<{ group: ChatOrder['group']; vacant: boolean; available: number }>()
defineEmits<{ showAgents: [] }>()
const { inbox, sessions, navigation } = usePhone()
const { rows, failed } = sessions
const { device } = useConnection()
const t = useRemoteText()
const empty = computed(() => {
  const { chats } = t.value
  if (!inbox.projects.value.length)
    return { title: chats.empty, text: device.value.start ? chats.first : chats.forbidden }
  return { title: chats.people.noSessions, text: chats.people.tapAgain }
})
</script>
<template>
  <StaleNotice v-if="group === 'agent'" :stale="inbox.failed.value" @retry="inbox.refresh" />
  <LoadingState v-if="!rows" :text="t.waits.chats" form="rows" :failed="failed" @retry="sessions.refresh" />
  <ViewEmpty v-else-if="vacant && available" :icon="MessageCircle" :title="t.chats.people.sessions">
    <UButton color="neutral" variant="outline" @click="$emit('showAgents')"
      >{{ t.chats.groups.agent }} · {{ available }}</UButton
    >
  </ViewEmpty>
  <ViewEmpty v-else-if="vacant" :icon="MessageCircle" :title="empty.title" :text="empty.text">
    <UButton v-if="!device.start" color="neutral" variant="outline" @click="navigation.toSettings">{{
      t.toDevice
    }}</UButton>
  </ViewEmpty>
</template>
