<script setup lang="ts">
/**
 * Eine Zeile im Reiter „Tickets“ des Dialogs „Autopilot“: Feature und Nummer in
 * Mono, der Titel kürzt, „Bug“ bei einem Bug, rechts Angaben und Knöpfe
 * (Slot). `stacked`: zwei Zeilen, damit der Titel lesbar bleibt
 * (Hängengeblieben). Darunter, was aufklappt (Slot `after`).
 */
import type { TicketLabel } from '../../autopilot/autopilot-view'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ label: TicketLabel; stacked?: boolean }>()
defineSlots<{ default?(): unknown; after?(): unknown }>()
const t = useMessages()
</script>

<template>
  <li>
    <div class="row" :class="{ stacked }">
      <span class="ticket-id">{{ label.feature }} #{{ label.number }}</span>
      <span class="ticket-title" :title="label.title"
        >{{ label.title }}<span v-if="label.bug" class="chip">{{ t.autopilot.tickets.bug }}</span></span
      >
      <span class="right"><slot /></span>
    </div>
    <slot name="after" />
  </li>
</template>

<style scoped>
/* Kein Hover-Grund: Eine Zeile ist keine Aktion, nur ihr Knopf. */
.row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 10px;
  min-height: 34px;
  padding: 3px 8px;
  border-radius: var(--radius-s);
}

.ticket-id {
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--text-s);
  white-space: nowrap;
}

.ticket-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chip {
  margin-inline-start: 6px;
  padding: 0 5px;
  color: var(--muted);
  font-size: var(--text-s);
  line-height: 1.5;
  white-space: nowrap;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
}

.right {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--muted);
  font-size: var(--text-s);
  white-space: nowrap;
}

.right :deep(.status-word) {
  display: inline-flex;
  gap: 5px;
  align-items: center;
}

.right :deep(.status-word)::before {
  width: 7px;
  height: 7px;
  flex: none;
  background: currentColor;
  border-radius: var(--radius-round);
  content: '';
}

.right :deep(.worktree-name) {
  font-family: var(--mono);
}

.right :deep(.ui-icon) {
  width: 12px;
  height: 12px;
  vertical-align: -1px;
  margin-inline-end: 3px;
}

.right :deep(.button) {
  min-height: 26px;
  padding: 2px 10px;
  font-size: var(--text-s);
}

.right :deep(time) {
  font-variant-numeric: tabular-nums;
}

/* Hängengeblieben: darunter Ursache, Zeit, Worktree und die Knöpfe rechts. */
.row.stacked {
  grid-template-columns: auto minmax(0, 1fr);
  padding-block: 5px;
}

.row.stacked .right {
  grid-column: 1 / -1;
  flex-wrap: wrap;
}

@media (forced-colors: active) {
  .right :deep(.status-word)::before {
    border: 1px solid CanvasText;
  }
}

/* Schmal: Der Worktree steht schon auf der Kachel; in den Zeilen bleibt Platz für den Titel. */
@media (max-width: 760px) {
  .row:not(.stacked) .right :deep(.worktree) {
    display: none;
  }
}
</style>
