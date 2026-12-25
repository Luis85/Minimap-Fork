<script setup lang="ts">
/**
 * Der aufgelöste Umfang auf der Seite eines Releases: je Eintrag eine Zeile, unter Epic und Feature ihre Tickets; der
 * Titel eines Epics oder Features führt zu seinem Board.
 */
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { kindIcons, type ScopeCard } from '../../../workflow/releases-view'
import ReleaseProgress from './ReleaseProgress.vue'
import ScopeRow from './ScopeRow.vue'
import ScopeTicketState from './ScopeTicketState.vue'
import ScopeTitle from './ScopeTitle.vue'
import './framed-list.css'

defineProps<{ cards: readonly ScopeCard[] }>()

const t = useMessages()
const words = computed(() => t.value.workflow.releases)
</script>

<template>
  <ul class="framed-list scope-rows">
    <li v-for="card in cards" :key="card.key">
      <ScopeRow v-if="!card.found" missing :title="card.title" :kind="words.common.kind[card.kind]" />
      <ScopeRow
        v-else-if="card.kind !== 'ticket'"
        :icon="kindIcons[card.kind]"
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
            :icon="card.kind === 'ticket' ? kindIcons.ticket : undefined"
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
.tickets {
  margin: 0;
  padding: 0;
  list-style: none;
}

.tickets.nested {
  padding: 0 0 6px 27px;
}

/* Die Tickets eines Epics oder Features stehen dichter als die Einträge. */
.nested :deep(.row) {
  min-height: 32px;
  padding-block: 4px;
}

.stand {
  flex: 0 1 280px;
}
</style>
