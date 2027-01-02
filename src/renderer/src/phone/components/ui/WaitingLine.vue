<script setup lang="ts">
/** Worauf die Ansicht gerade wartet, und nach einigen Sekunden, dass es länger dauert (remote-control/374). */
import { useLate } from '../../composables/use-late'

defineProps<{
  text: string
  late: string
}>()
const isLate = useLate()
</script>

<template>
  <p class="m-0 flex min-w-0 flex-1 items-center gap-2 text-sm text-muted" role="status">
    <i class="dot" aria-hidden="true" /><span class="min-w-0 wrap-anywhere">{{ isLate ? late : text }}</span>
  </p>
</template>

<style scoped>
.dot {
  flex: none;
  width: 7px;
  height: 7px;
  background: var(--accent);
  border-radius: 50%;
  animation: breathe 1.4s ease-in-out infinite alternate;
}

@keyframes breathe {
  to {
    opacity: 0.25;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dot {
    animation: none;
  }
}
</style>
