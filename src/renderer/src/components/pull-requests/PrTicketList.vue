<script setup lang="ts">
/** Die Tickets eines Pull Requests in der Detailansicht des Fensters, offene zuerst; eines führt in die Seitenleiste. */
import { computed } from 'vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import type { PrTicketsState } from '../../composables/use-pr-tickets'
import { useSidebarActions } from '../../composables/use-sidebar-actions'

const props = defineProps<{
  tickets: PrTicketsState['tickets']
  /** Sie lassen sich hier lösen. */
  changeable: boolean
  disabled: boolean
}>()
defineEmits<{ unlink: [path: string] }>()
const actions = useSidebarActions()
const t = usePrMessages()
const words = computed(() => t.value.pullRequests.progress)
const items = computed(() => props.tickets.items.toSorted((a, b) => Number(!!a.built) - Number(!!b.built)))
</script>
<template>
  <ul>
    <li v-for="(ticket, index) in items" :key="ticket.path ?? index" class="pr-row">
      <button
        v-if="ticket.path !== undefined && !ticket.missing"
        type="button"
        class="pr-entry"
        @click="actions.openTicket(ticket.path)"
      >
        {{ ticket.name }}<small>{{ ticket.state }}</small>
      </button>
      <span v-else class="pr-entry gone"> {{ ticket.name }}<small>{{ ticket.state ?? words.missing }}</small> </span>
      <button
        v-if="changeable && ticket.path !== undefined"
        type="button"
        class="button quiet"
        :disabled="disabled"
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
