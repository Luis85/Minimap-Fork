<script setup lang="ts">
/** Der Fortschritt eines Pull Requests im Fenster (remote-control/532): Balken und Zahl, aufgeklappt seine Tickets, offene zuerst. */
import { computed, ref } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePrTickets } from '../../composables/use-pr-tickets'
import { active } from '../../pull-requests/list'
import PrTicketList from './PrTicketList.vue'
import PrTicketSearch from './PrTicketSearch.vue'

const props = defineProps<{ pr: PullRequest }>()
const t = usePrMessages()
const words = computed(() => t.value.pullRequests.progress)
const { state, failed, busy, problem, change } = usePrTickets(() => props.pr.id)
const linked = computed(() => (state.value?.tickets.items ?? []).flatMap(({ path }) => path ?? []))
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
        <PrTicketList
          :tickets="state.tickets"
          :changeable="changeable"
          :disabled="busy"
          @unlink="change($event, false)"
        />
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
  border-radius: var(--radius-s);
}
progress::-webkit-progress-bar {
  background: transparent;
}
progress::-webkit-progress-value {
  background: var(--green);
}
</style>
