<script setup lang="ts">
/** Der Fortschritt eines Releases oder eines Eintrags: ein Balken und dasselbe als Wort, mit den verworfenen (D12). */
import type { TicketProgress } from '../../../../../shared/releases/scope'
import { progressText } from '../../../workflow/releases-view'
import ProgressBar from './ProgressBar.vue'

defineProps<{
  progress: TicketProgress
  /** Was ohne zählbare Tickets da steht. */
  empty: string
}>()
</script>

<template>
  <div class="release-progress">
    <ProgressBar v-if="progress.total" :done="progress.done" :total="progress.total" />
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

.words {
  font-size: var(--text-m);
  font-variant-numeric: tabular-nums;
}

.words.none {
  color: var(--muted);
}
</style>
