<script setup lang="ts">
/** In der Übersicht: welche Prüfungen fehlschlugen, und der Weg zu ihnen. Ohne Namen laden sie noch. */
import AppIcon from '../../../components/ui/AppIcon.vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ names: string[] }>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
</script>

<template>
  <button type="button" data-slot="row" class="row-button failed" @click="$emit('open')">
    <span class="text"
      ><span class="bad">{{ names.length ? t.pulls.failedChecks(names.length) : t.pulls.ci.failed }}</span
      ><span class="names">{{ names.join(', ') || t.loading }}</span></span
    >
    <AppIcon name="right" />
  </button>
</template>

<style scoped>
.row-button.failed {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-top: 8px;
}

.text {
  flex: 1;
  min-width: 0;
}

.names {
  display: block;
  overflow: hidden;
  color: var(--muted);
  font-size: var(--text-m);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
