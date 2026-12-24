<script setup lang="ts">
/**
 * Ein Eintrag im Umfang als Karte einer Bahn (D14): ein Epic mit seinen Features zum Aufklappen, ein Feature mit seinem
 * Fortschritt, ein Ticket mit seinem Zustand als Wort. Fehlt das Ziel, steht seine Kennung mit „nicht gefunden“ da.
 */
import { computed, ref } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import type { ScopeCard } from '../../../workflow/releases-view'
import AppIcon from '../../ui/AppIcon.vue'
import ReleaseProgress from './ReleaseProgress.vue'
import ScopeTicketState from './ScopeTicketState.vue'

const props = defineProps<{ card: ScopeCard }>()

const t = useMessages()
const words = computed(() => t.value.workflow.releases)
const open = ref(false)
const ticket = computed(() => (props.card.kind === 'ticket' ? props.card.tickets[0] : undefined))
const icon = computed(() => (!props.card.found ? 'warning' : props.card.kind === 'ticket' ? 'ticket' : 'board'))
</script>

<template>
  <li class="scope-card" :class="card.kind">
    <button
      v-if="card.kind === 'epic' && card.found"
      type="button"
      class="top"
      :aria-expanded="open"
      @click="open = !open"
    >
      <AppIcon name="layers" class="kind-icon" />
      <span class="name">
        <strong>{{ card.title }}</strong>
        <span class="kind">{{ words.kind.epic }} · {{ words.featureCount(card.members.length) }}</span>
      </span>
      <AppIcon name="down" class="chevron" :class="{ open }" />
    </button>
    <div v-else class="top">
      <AppIcon :name="icon" class="kind-icon" />
      <span class="name">
        <span v-if="ticket" class="reference">{{ ticket.reference }}</span>
        <strong :class="{ id: !card.found }">{{ card.title }}</strong>
        <span v-if="!card.found" class="kind">{{ words.kind[card.kind] }}</span>
      </span>
    </div>

    <p v-if="!card.found" class="fact"><span class="quiet-badge">{{ words.notFound }}</span></p>
    <p v-else-if="ticket" class="fact"><ScopeTicketState :state="ticket.state" /></p>
    <ReleaseProgress v-else :progress="card.progress" :empty="words.noTickets" />

    <ul v-if="open && card.members.length" class="members">
      <li v-for="member in card.members" :key="member.id">
        <strong>{{ member.title }}</strong>
        <ReleaseProgress :progress="member.progress" :empty="words.noTickets" />
      </li>
    </ul>
  </li>
</template>

<style scoped>
.scope-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  list-style: none;
  background: var(--base);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

/* Ein Epic ist ein Behälter: stärkerer Rahmen, wie die Epic-Karte im Feature Backlog. */
.scope-card.epic {
  background: var(--surface);
  border-color: var(--line-strong);
}

.top {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 0;
  color: inherit;
  font: inherit;
  text-align: left;
  background: none;
  border: 0;
}

button.top {
  cursor: pointer;
}

.kind-icon {
  flex: none;
  width: 16px;
  height: 16px;
  margin-top: 2px;
  color: var(--muted);
}

.name {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.name strong {
  font-size: var(--text-base);
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.name strong.id,
.reference {
  font-family: var(--mono);
  font-size: var(--text-s);
  font-weight: 400;
}

.kind,
.reference {
  color: var(--muted);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}

.chevron {
  flex: none;
  width: 14px;
  height: 14px;
  margin-top: 3px;
  color: var(--muted);
  transform: rotate(-90deg);
}

.chevron.open {
  transform: none;
}

.fact {
  margin: 0;
}

.members {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 8px 0 0;
  list-style: none;
  border-top: 1px solid var(--line);
}

.members strong {
  font-size: var(--text-m);
  font-weight: 600;
  overflow-wrap: anywhere;
}
</style>
