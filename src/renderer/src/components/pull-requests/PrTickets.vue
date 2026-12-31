<script setup lang="ts">
/** Der Fortschritt eines Pull Requests im Fenster (remote-control/532): Balken und Zahl, aufgeklappt seine Tickets, offene zuerst. */
import { computed, ref } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePrTickets } from '../../composables/use-pr-tickets'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { active } from '../../pull-requests/list'
import PrTicketSearch from './PrTicketSearch.vue'

const props = defineProps<{ pr: PullRequest }>()
const actions = useSidebarActions()
const t = usePrMessages()
const words = computed(() => t.value.pullRequests.progress)
const { state, failed, busy, problem, change } = usePrTickets(() => props.pr.id)
const items = computed(() =>
  (state.value?.tickets.items ?? []).toSorted((a, b) => Number(!!a.built) - Number(!!b.built))
)
const linked = computed(() => items.value.flatMap(({ path }) => path ?? []))
const total = computed(() => state.value?.tickets.total ?? 0)
const changeable = computed(() => props.pr.local && active(props.pr))
const searching = ref(false)
</script>
<template>
  <section v-if="state || failed" class="progress">
    <h2>{{ words.title }}</h2>
    <p v-if="!state" class="pr-warning" role="status">{{ words.unread }}</p>
    <template v-else-if="state.progress">
      <!-- Die Zahl steht in der Zeile darunter. -->
      <progress :value="state.progress.built" :max="state.progress.total" aria-hidden="true" />
      <details>
        <summary>{{ words.built(state.progress) }}</summary>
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
            <span v-else class="pr-entry gone">
              {{ ticket.name }}<small>{{ ticket.state ?? words.missing }}</small>
            </span>
            <button
              v-if="changeable && ticket.path !== undefined"
              type="button"
              class="button quiet"
              :disabled="busy"
              :aria-label="words.unlink(ticket.name)"
              @click="change(ticket.path, false)"
            >
              ×
            </button>
          </li>
        </ul>
        <p v-if="total > items.length" class="pr-muted">{{ words.first(items.length, total) }}</p>
      </details>
    </template>
    <p v-else class="pr-muted">{{ words.none }}</p>
    <template v-if="changeable && state">
      <button type="button" class="button" :aria-expanded="searching" @click="searching = !searching">
        {{ words.link }}
      </button>
      <PrTicketSearch v-if="searching" :linked="linked" :disabled="busy" @link="change($event, true)" />
    </template>
    <p v-if="problem" class="pr-warning" role="alert">{{ words.refused[problem] }}</p>
  </section>
</template>
<style scoped>
progress {
  display: block;
  width: 100%;
  height: 8px;
  appearance: none;
  overflow: hidden;
  background: var(--inset);
  border: 0;
  border-radius: 4px;
}
progress::-webkit-progress-bar {
  background: transparent;
}
progress::-webkit-progress-value {
  background: var(--green);
}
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
