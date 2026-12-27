<script setup lang="ts">
/** Wovon die Nachricht abzweigt, über dem Eingabefeld: ein Chat oder eine Antwort darin; dort führt das Kreuz zurück ans Ende. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Split, X } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ text: string; ends?: boolean }>()
defineEmits<{ end: [] }>()
const t = useRemoteText()
</script>

<template>
  <span class="spot"
    ><Split aria-hidden="true" /><span class="truncate">{{ text }}</span
    ><UButton
      v-if="ends"
      class="flex-none"
      square
      :icon="X"
      color="neutral"
      variant="ghost"
      :aria-label="t.tree.atEnd"
      @click="$emit('end')"
  /></span>
</template>

<style scoped>
.spot {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: center;
  min-width: 0;
  padding-left: 10px;
  color: var(--accent);
  font-size: var(--text-m);
}

.truncate {
  flex: 1;
}
</style>
