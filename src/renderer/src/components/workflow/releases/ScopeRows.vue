<script setup lang="ts">
/** Der aufgelöste Umfang auf der Seite eines Releases: je Eintrag eine Zeile, unter Epic und Feature ihre Tickets. */
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import type { ScopeCard } from '../../../workflow/releases-view'
import AppIcon from '../../ui/AppIcon.vue'
import ReleaseProgress from './ReleaseProgress.vue'
import ScopeTicketState from './ScopeTicketState.vue'

defineProps<{ cards: readonly ScopeCard[] }>()

const t = useMessages()
const words = computed(() => t.value.workflow.releases)
const icons = { epic: 'layers', feature: 'board', ticket: 'ticket' } as const
</script>

<template>
  <ul class="scope-rows">
    <li v-for="card in cards" :key="card.key">
      <div v-if="card.kind !== 'ticket' || !card.found" class="row entry">
        <AppIcon :name="card.found ? icons[card.kind] : 'warning'" class="kind-icon" />
        <span class="title">
          <strong :class="{ id: !card.found }">{{ card.title }}</strong>
          <span class="kind">{{ words.kind[card.kind] }}</span>
        </span>
        <span v-if="!card.found" class="quiet-badge">{{ words.notFound }}</span>
        <ReleaseProgress v-else class="stand" :progress="card.progress" :empty="words.noTickets" />
      </div>
      <ul v-if="card.tickets.length" class="tickets" :class="{ nested: card.kind !== 'ticket' }">
        <li v-for="ticket in card.tickets" :key="ticket.path" class="row">
          <AppIcon v-if="card.kind === 'ticket'" :name="icons.ticket" class="kind-icon" />
          <span class="title">
            <span class="reference">{{ ticket.reference }}</span>
            <span>{{ ticket.title }}</span>
          </span>
          <ScopeTicketState :state="ticket.state" />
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

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  min-height: 32px;
  padding: 4px 12px;
  font-size: var(--text-m);
}

.tickets.nested {
  padding: 0 0 6px 27px;
}

.kind-icon {
  flex: none;
  width: 15px;
  height: 15px;
  color: var(--muted);
}

.title {
  display: flex;
  flex: 1 1 200px;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.title strong {
  font-weight: 600;
}

.title strong.id,
.reference {
  font-family: var(--mono);
  font-size: var(--text-s);
  font-weight: 400;
}

.kind,
.reference {
  color: var(--muted);
  font-size: var(--text-s);
}

.stand {
  flex: 0 1 280px;
}
</style>
