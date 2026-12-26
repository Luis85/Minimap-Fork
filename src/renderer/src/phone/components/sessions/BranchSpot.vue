<script setup lang="ts">
/** Die Antwort, ab der die Nachricht abzweigt, über dem Eingabefeld; das Kreuz führt zurück ans Ende des Gesprächs. */
import { Split } from '@lucide/vue'
import AppIcon from '../../../components/ui/AppIcon.vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ text: string }>()
defineEmits<{ end: [] }>()
const t = useRemoteText()
</script>

<template>
  <span class="spot"
    ><Split aria-hidden="true" /><span class="truncate">{{ t.tree.at(text) }}</span
    ><button type="button" class="icon-button" :aria-label="t.tree.atEnd" @click="$emit('end')">
      <AppIcon name="close" /></button
  ></span>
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
