<script setup lang="ts">
/** Ein Balken mit seinem Anteil: der Kontext oder ein Zeitfenster des Kontingents (remote-control/221, 261). */
defineProps<{
  name: string
  /** Der Anteil als Wort, etwa „83 %“. */
  word: string
  /** In Prozent. */
  used: number
  /** Es wird eng. */
  high: boolean
  notes: readonly string[]
}>()
</script>

<template>
  <div class="gauge" :class="{ high }">
    <b>{{ name }}</b><b class="word">{{ word }}</b>
    <i class="track" aria-hidden="true"><i :style="{ width: `${used}%` }" /></i>
    <small v-if="notes.some(Boolean)">{{ notes.filter(Boolean).join(' · ') }}</small>
  </div>
</template>

<style scoped>
.gauge {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px 12px;
  padding: 12px 0;
  font-size: var(--text-m);
  font-variant-numeric: tabular-nums;
}

b {
  font-weight: 600;
}

.high .word {
  color: var(--amber);
}

.track {
  grid-column: 1 / -1;
  height: 8px;
  overflow: hidden;
  background: var(--line);
  border-radius: 4px;
}

.track > i {
  display: block;
  height: 100%;
  background: var(--blue);
  border-radius: inherit;
}

.high .track > i {
  background: var(--amber);
}

small {
  grid-column: 1 / -1;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
