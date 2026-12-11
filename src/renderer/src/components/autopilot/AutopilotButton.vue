<script setup lang="ts">
/**
 * Der Knopf „Autopilot“ im Kopf von „Sessions“ vor „Beendet“ (always-on-agents/08,
 * Q20, Q32, Q34): der Zustand als Wort, „Autopilot aus“, „Autopilot · 1 von 1
 * läuft · 7 in Ready“, „Autopilot angehalten“. Farbe nur, wo sie Status ist: der
 * Punkt blau, wenn etwas läuft, rot bei „angehalten“; „an“ selbst ohne Farbe.
 * Ein Klick öffnet den Dialog; ein- und ausgeschaltet wird dort.
 */
import { computed } from 'vue'
import { autopilotSummary } from '../../autopilot/autopilot-view'
import { useMessages } from '../../composables/use-i18n'
import { useAutopilotStore } from '../../stores/autopilot'
import { useDialogsStore } from '../../stores/dialogs'
import { useWorkflowStateStore } from '../../stores/workflow-state'

const autopilot = useAutopilotStore()
const board = useWorkflowStateStore()
const dialogs = useDialogsStore()
const t = useMessages()

// `m()` in `autopilotSummary` liest die Sprache: Der Text folgt jedem Wechsel.
const summary = computed(() => autopilotSummary(autopilot.view, board.config?.columns ?? []))
const tone = computed(() => {
  const found = summary.value
  if (found?.tone === 'paused') return 'status-failed'
  if (found?.running?.active) return 'status-running'
  return found?.tone === 'off' ? 'off' : undefined
})
</script>

<template>
  <button type="button" class="button autopilot-button" :class="tone" @click="dialogs.show({ kind: 'autopilot' })">
    <span class="dot" aria-hidden="true"></span>
    <span v-if="summary?.tone === 'off'">{{ t.autopilot.name }} {{ t.autopilot.off }}</span>
    <span v-else-if="summary?.tone === 'paused'"
      >{{ t.autopilot.name }} <span class="word">{{ t.autopilot.paused }}</span></span
    >
    <span v-else
      >{{ t.autopilot.name }}
      <span v-if="summary?.running" class="rest"
        >· <span :class="{ word: summary.running.active }">{{ summary.running.text }}</span
        ><template v-if="summary.queue"> · {{ summary.queue }}</template></span
      ></span
    >
  </button>
</template>

<style scoped>
/* Wie im Clickdummy (.ap-button): Punkt und Wort in der Farbe des Status (status.css), sonst neutral. */
.autopilot-button {
  gap: 7px;
}

.dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: var(--radius-round);
  background: var(--status-color, var(--muted));
}

.autopilot-button.off {
  color: var(--muted);
}

.autopilot-button.off .dot {
  background: transparent;
  border: 1px solid var(--muted);
}

.word {
  color: var(--status-color, inherit);
  font-weight: 600;
}

.rest {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

@media (forced-colors: active) {
  .dot {
    border: 1px solid CanvasText;
  }
}
</style>
