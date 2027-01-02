<script setup lang="ts">
/** Der Füllstand des Kontexts als Ring, wie im Kopf am Handy (`ContextMeter.vue`). Die Zahl steht daneben im Feld. */
defineProps<{ filled: number }>()
</script>

<template>
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" opacity="0.3" />
    <circle cx="8" cy="8" r="6.5" pathLength="100" :stroke-dasharray="`${filled} 100`" transform="rotate(-90 8 8)" />
  </svg>
</template>
