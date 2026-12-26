<script setup lang="ts">
/**
 * Ein Eintrag im Abschnitt *Journal* (agenten-zugriff/45): wen er betrifft, was geschah, wann und auf welchem Weg. Der Name
 * steht für sich, damit er den Satz dahinter nicht umdreht. Den Fokus bekommt er nur vom Abschnitt, nach dem Blättern.
 */
import type { JournalRow } from '../../agent-access/journal-view'
import { formatTime, formatWhen } from '../../util/format'

defineProps<{ row: JournalRow }>()
</script>

<template>
  <li class="journal-entry" :data-foreign="row.foreign || undefined" :data-seq="row.seq" tabindex="-1">
    <span class="what">
      <template v-if="row.name === undefined">{{ row.what }}</template>
      <template v-else><bdi>{{ row.name }}</bdi>: {{ row.what }}</template>
    </span>
    <span class="meta">
      <time :datetime="new Date(row.at).toISOString()" :title="formatTime(row.at)">{{ formatWhen(row.at) }}</time>
      {{ row.how && `· ${row.how}` }}
    </span>
  </li>
</template>

<style scoped>
.journal-entry {
  display: grid;
  gap: 2px;
  padding: 6px;
  color: var(--text);
  overflow-wrap: anywhere;
}

.journal-entry + .journal-entry {
  border-top: 1px solid var(--line);
}

/* Nach innen, sonst schneidet die Liste den Ring ab. */
.journal-entry:focus-visible {
  outline-offset: -2px;
}

.meta {
  color: var(--muted);
  font-size: var(--text-s);
}

.journal-entry[data-foreign] {
  font-weight: 600;
}

.journal-entry[data-foreign] .meta {
  color: var(--text);
}
</style>
