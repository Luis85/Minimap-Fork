<script setup lang="ts">
/** Ein Freigabekriterium: Titel, Bezug zum Ticket und Stand als Wort; ohne Ticket mit Kästchen zum Abhaken. */
import { useMessages } from '../../../composables/use-i18n'
import type { CriteriaView } from '../../../workflow/release-criteria'
import AppIcon from '../../ui/AppIcon.vue'
import ScopeRow from './ScopeRow.vue'
import ScopeTicketState from './ScopeTicketState.vue'

defineProps<{
  row: CriteriaView['rows'][number]
  /** Sonst ist die Zeile nur zu lesen (D9). */
  editable: boolean
}>()
const emit = defineEmits<{ tick: [done: boolean]; remove: [] }>()
const t = useMessages()
</script>

<template>
  <ScopeRow :icon="row.missing ? 'warning' : undefined" :reference="row.reference" :title="row.title">
    <span v-if="row.missing" class="quiet-badge">{{ row.state.word }}</span>
    <label v-else-if="editable && row.done !== undefined" class="by-hand">
      <input
        type="checkbox"
        :checked="row.done"
        :aria-label="row.title"
        @change="emit('tick', ($event.target as HTMLInputElement).checked)"
      />
      {{ row.state.word }}
    </label>
    <ScopeTicketState v-else :state="row.state" />
    <button
      v-if="editable"
      type="button"
      class="icon-button"
      :aria-label="t.workflow.releases.criteria.remove(row.title)"
      @click="emit('remove')"
    >
      <AppIcon name="close" />
    </button>
  </ScopeRow>
</template>

<style scoped>
.by-hand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
  color: var(--muted);
  font-size: var(--text-s);
  white-space: nowrap;
  cursor: pointer;
}

.icon-button .ui-icon {
  width: 14px;
  height: 14px;
}
</style>
