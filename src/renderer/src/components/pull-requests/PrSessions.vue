<script setup lang="ts">
/** Die verknüpften Sessions eines Pull Requests, die jüngste zuerst; ein Klick zeigt sie in der Seitenleiste. */
import { computed } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { useMessages } from '../../composables/use-i18n'
import { providerName, providerOf } from '../../sessions/session-identity'
import { titleOf } from '../../sessions/status'
import { useRightSidebarStore } from '../../stores/right-sidebar'
import { useSessionsStore } from '../../stores/sessions'

const props = defineProps<{ pr: PullRequest }>()
defineSlots<{ title?(): unknown; none?(): unknown }>()
const messages = useMessages()
const sidebar = useRightSidebarStore()
const sessions = useSessionsStore()
const rows = computed(() =>
  (sessions.sessions ?? [])
    .filter(({ id }) => props.pr.sessions?.includes(id))
    .sort((a, b) => b.lastActivity - a.lastActivity)
)
</script>
<template>
  <slot v-if="rows.length" name="title" />
  <ul v-if="rows.length">
    <li v-for="session in rows" :key="session.id">
      <button type="button" class="button quiet" @click="sidebar.showSession(session)">
        {{ titleOf(session) }} · {{ providerName(providerOf(session), messages.providerSettings) }}
      </button>
    </li>
  </ul>
  <slot v-else name="none" />
</template>
<style scoped>
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
button.button {
  white-space: normal;
  text-align: left;
  overflow-wrap: anywhere;
}
</style>
