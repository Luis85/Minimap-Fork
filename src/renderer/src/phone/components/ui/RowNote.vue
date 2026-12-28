<script setup lang="ts">
/** Die eine Besonderheit unter einer Zeile, mit Zeichen und Wort. */
import type { RowNote } from '../../row-note'

defineProps<{ note: RowNote }>()
const tones: Record<RowNote['tone'], string> = { yours: 'text-warning', broken: 'text-error', quiet: 'text-muted' }
</script>

<template>
  <span data-slot="row-note" class="mt-0.5 flex items-start gap-1.5 text-sm" :class="tones[note.tone]"
    ><component :is="note.icon" class="mt-0.5 size-4 flex-none" aria-hidden="true" /><span
      class="line-clamp-2 min-w-0 wrap-anywhere"
      >{{ note.text }}</span
    ></span
  >
</template>
