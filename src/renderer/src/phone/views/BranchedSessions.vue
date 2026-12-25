<script setup lang="ts">
/** Was aus dem Hauptchat abzweigte, an der Stelle des Gesprächs. */
import type { RemoteRow } from '../../../../shared/remote'
import { useMessages } from '../../composables/use-i18n'
import SessionRow from './SessionRow.vue'

defineProps<{ rows: readonly RemoteRow[] }>()
defineEmits<{ open: [row: RemoteRow] }>()
const messages = useMessages()
</script>

<template>
  <div class="scroll">
    <ul class="rows" :aria-label="messages.sidebar.mainChat.branches(rows.length)">
      <li v-for="row in rows" :key="row.id"><SessionRow :row="row" stated @open="$emit('open', row)" /></li>
    </ul>
  </div>
</template>
