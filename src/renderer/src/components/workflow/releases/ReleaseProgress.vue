<script setup lang="ts">
/** Der Fortschritt eines Releases oder eines Eintrags: ein Balken und dasselbe als Wort, mit den verworfenen (D12). */
import type { TicketProgress } from '../../../../../shared/releases/scope'
import { progressText } from '../../../workflow/releases-view'

defineProps<{
  progress: TicketProgress
  /** Was ohne zählbare Tickets da steht. */
  empty: string
}>()
</script>

<template>
  <div class="release-progress">
    <span v-if="progress.total" class="bar" aria-hidden="true">
      <span class="done" :style="{ width: `${(progress.done / progress.total) * 100}%` }"></span>
    </span>
    <span class="words" :class="{ none: !progress.total }">{{ progressText(progress, empty) }}</span>
  </div>
</template>

<style scoped>
.release-progress {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

/* Erledigt in Nebelgrau wie beim Balken eines Features (`EpicStand.vue`): keine Statusfarbe für Tickets. */
.bar {
  display: flex;
  height: 4px;
  overflow: hidden;
  background: var(--line);
  border-radius: var(--radius-round);
}

.done {
  background: var(--muted);
}

.words {
  font-size: var(--text-m);
  font-variant-numeric: tabular-nums;
}

.words.none {
  color: var(--muted);
}
</style>
