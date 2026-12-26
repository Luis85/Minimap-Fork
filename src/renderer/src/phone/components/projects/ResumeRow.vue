<script setup lang="ts">
/** „Weiter, wo du warst“ über den Projekten: die letzte Stelle mit Titel und Projekt. */
import { History } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ title: string; project: string; disabled: boolean }>()
defineEmits<{ resume: [] }>()
const t = useRemoteText()
</script>

<template>
  <button type="button" class="row-button resume" :disabled="disabled" @click="$emit('resume')">
    <History class="sign" :size="20" aria-hidden="true" />
    <span class="text">
      <span class="label">{{ t.projects.resume }}</span>
      <span class="row-title">{{ title }}</span>
      <span class="label truncate">{{ project }}</span>
    </span>
  </button>
</template>

<style scoped>
.row-button.resume {
  display: flex;
  gap: 12px;
  align-items: center;
}

.sign {
  flex: none;
  color: var(--muted);
  stroke-width: 1.75;
}

.text {
  flex: 1;
  min-width: 0;
}

.label {
  display: block;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
