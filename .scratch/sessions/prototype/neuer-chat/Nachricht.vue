<script setup lang="ts">
/** Die eigene Nachricht im Verlauf, mit allem, was mitging: Herkunft, Dateien und Ticket. */
import { CornerDownRight, FileText, Ticket } from '@lucide/vue'
import type { DraftEntry } from './entwuerfe'
import type { texts } from './texte'

defineProps<{ text: string; carried?: Pick<DraftEntry, 'from' | 'files' | 'ticket'> | undefined; words: (typeof texts)['de'] }>()
</script>

<template>
  <div class="eigene">
    <p v-if="text">{{ text }}</p>
    <ul v-if="carried && (carried.from || carried.files.length || carried.ticket)">
      <li v-if="carried.from"><CornerDownRight :size="13" aria-hidden="true" /> {{ words.from }} {{ carried.from.title }}</li>
      <li v-for="file in carried.files" :key="file"><FileText :size="13" aria-hidden="true" /> {{ file }}</li>
      <li v-if="carried.ticket"><Ticket :size="13" aria-hidden="true" /> {{ words.ticket }} #{{ carried.ticket }}</li>
    </ul>
  </div>
</template>

<style scoped>
.eigene {
  width: fit-content;
  max-width: 85%;
  margin: 0 0 8px auto;
  padding: 9px 14px;
  overflow-wrap: anywhere;
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  background: var(--surface);
}
p {
  margin: 0;
  white-space: pre-wrap;
}
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--muted);
  font-size: var(--text-s);
}
p + ul {
  margin-top: 5px;
}
li {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
</style>
