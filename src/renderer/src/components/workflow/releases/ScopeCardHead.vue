<script setup lang="ts">
/** Der Kopf einer Karte im Umfang: Symbol, Kennung und Titel; ein Epic klappt damit seine Features auf. */
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import type { ScopeCard } from '../../../workflow/releases-view'
import AppIcon from '../../ui/AppIcon.vue'

const props = defineProps<{ card: ScopeCard }>()
const open = defineModel<boolean>('open', { required: true })

const t = useMessages()
const words = computed(() => t.value.workflow.releases)
const reference = computed(() => (props.card.kind === 'ticket' ? props.card.tickets[0]?.reference : undefined))
const icon = computed(() => (!props.card.found ? 'warning' : props.card.kind === 'ticket' ? 'ticket' : 'board'))
</script>

<template>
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
      <span v-if="reference" class="reference">{{ reference }}</span>
      <strong :class="{ id: !card.found }">{{ card.title }}</strong>
      <span v-if="!card.found" class="kind">{{ words.kind[card.kind] }}</span>
    </span>
  </div>
</template>

<style scoped>
.top {
  display: flex;
  flex: 1;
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
</style>
