<script setup lang="ts">
/** Die Tickets eines Pull Requests in der Detailansicht des Fensters, offene zuerst; eines führt in die Seitenleiste. */
import { computed } from 'vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import type { PrTicketsState } from '../../composables/use-pr-tickets'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useWorkflowStateStore } from '../../stores/workflow-state'

const props = defineProps<{
  tickets: PrTicketsState['tickets']
  /** Sie lassen sich hier lösen. */
  changeable: boolean
  /** Eine Änderung läuft: Die Knöpfe behalten den Fokus. */
  busy: boolean
}>()
defineEmits<{ unlink: [path: string] }>()
const actions = useSidebarActions()
const workflow = useWorkflowStateStore()
/** Was das Board nicht kennt, etwa nur in einem anderen Worktree, lässt sich nicht öffnen. */
const known = computed(() => new Set<string>(workflow.tickets.map(({ path }) => path)))
const t = usePrMessages()
const words = computed(() => t.value.pullRequests.progress)
const items = computed(() => props.tickets.items.toSorted((a, b) => Number(!!a.built) - Number(!!b.built)))
</script>
<template>
  <ul>
    <li v-for="(ticket, index) in items" :key="ticket.path ?? index" class="pr-row">
      <button
        v-if="ticket.path !== undefined && known.has(ticket.path)"
        type="button"
        class="pr-entry"
        @click="actions.openTicket(ticket.path)"
      >
        {{ ticket.name }}<small>{{ ticket.state }}</small>
      </button>
      <span v-else class="pr-entry gone">
        {{ ticket.name }}<small>{{ ticket.missing ? words.missing : ticket.state }}</small>
      </span>
      <button
        v-if="changeable && ticket.path !== undefined"
        type="button"
        class="button quiet"
        :aria-disabled="busy || undefined"
        :aria-label="words.unlink(ticket.name)"
        @click="$emit('unlink', ticket.path)"
      >
        ×
      </button>
    </li>
  </ul>
  <p v-if="tickets.total > items.length" class="pr-muted">{{ words.first(items.length, tickets.total) }}</p>
</template>
<style scoped>
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
li.pr-row {
  flex-wrap: nowrap;
}
.pr-entry {
  flex: 1;
  min-width: 0;
}
.pr-entry.gone {
  cursor: default;
}
</style>
