<script setup lang="ts">
/** Führt zurück ans Ende, wenn es nicht zu sehen ist, wie auf der Handyseite (`ToEnd.vue`). */
import { ArrowDown } from '@lucide/vue'

defineProps<{ label: string; touch: boolean }>()
</script>

<template>
  <button type="button" class="button zum-ende" :class="{ touch }" :aria-label="label" :title="label"><ArrowDown aria-hidden="true" /></button>
</template>

<style scoped>
.zum-ende {
  width: 32px;
  height: 32px;
  min-height: 0;
  justify-content: center;
  padding: 0;
  border-color: var(--line-strong);
  border-radius: 50%;
  background: var(--surface);
}
.zum-ende.touch {
  width: 44px;
  height: 44px;
}
svg {
  width: 16px;
  height: 16px;
}
</style>
