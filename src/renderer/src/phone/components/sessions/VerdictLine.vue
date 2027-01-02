<script setup lang="ts">
/** Eine beantwortete Freigabe als Zeile über dem Eingabefeld (remote-control/367). Vorgelesen wird sie am Kopf des Chats. */
import ScreenBar from '../frame/ScreenBar.vue'

/** Ohne Worte steht nichts da. */
defineProps<{ words: string | undefined }>()
</script>

<template>
  <ScreenBar v-if="words" class="verdict"><span>{{ words }}</span></ScreenBar>
</template>

<style scoped>
.verdict span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (prefers-reduced-motion: no-preference) {
  .verdict {
    animation: settle 160ms ease-out;
  }
}

@keyframes settle {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
}
</style>
