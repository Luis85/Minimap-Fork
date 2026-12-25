<script setup lang="ts">
/** Der aufgelöste Umfang auf der Seite eines Releases: je Eintrag eine Zeile, unter Epic und Feature ihre Tickets; deren Titel führt zu ihrem Board. */
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import type { ScopeCard } from '../../../workflow/releases-view'
import ReleaseProgress from './ReleaseProgress.vue'
import ScopeRow from './ScopeRow.vue'
import ScopeTicketState from './ScopeTicketState.vue'
import ScopeTitle from './ScopeTitle.vue'

defineProps<{ cards: readonly ScopeCard[] }>()

const t = useMessages()
const words = computed(() => t.value.workflow.releases)
const icons = { epic: 'layers', feature: 'board', ticket: 'ticket' } as const
</script>

<template>
  <ul class="scope-rows">
    <li v-for="card in cards" :key="card.key">
      <ScopeRow v-if="!card.found" missing icon="warning" :title="card.title" :kind="words.common.kind[card.kind]">
        <span class="quiet-badge">{{ words.common.notFound }}</span>
      </ScopeRow>
      <ScopeRow
        v-else-if="card.kind !== 'ticket'"
        :icon="icons[card.kind]"
        :title="card.title"
        :kind="words.common.kind[card.kind]"
      >
        <template #title><ScopeTitle :kind="card.kind" :id="card.id" :title="card.title" /></template>
        <ReleaseProgress
          class="stand"
          :progress="card.progress"
          :states="card.states"
          :empty="t.workflow.features.noTickets"
        />
      </ScopeRow>
      <ul v-if="card.tickets.length" class="tickets" :class="{ nested: card.kind !== 'ticket' }">
        <li v-for="ticket in card.tickets" :key="ticket.path">
          <ScopeRow
            :icon="card.kind === 'ticket' ? icons.ticket : undefined"
            :reference="ticket.reference"
            :title="ticket.title"
          >
            <ScopeTicketState :state="ticket.state" />
          </ScopeRow>
        </li>
      </ul>
    </li>
  </ul>
</template>

<style scoped>
.scope-rows,
.tickets {
  margin: 0;
  padding: 0;
  list-style: none;
}

.scope-rows {
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.scope-rows > li + li {
  border-top: 1px solid var(--line);
}

.tickets.nested {
  padding: 0 0 6px 27px;
}

.stand {
  flex: 0 1 280px;
}
</style>
