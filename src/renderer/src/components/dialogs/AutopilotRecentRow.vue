<script setup lang="ts">
/**
 * Eine Zeile unter „Letzte Läufe“ im Reiter „Tickets“ (always-on-agents/08,
 * Q33): das Ergebnis als Wort, Punkt nur bei einem Ton, dazu das Ende mit
 * Beginn und Ende als Hinweis.
 */
import { computed } from 'vue'
import { resultTone, type RecentRow } from '../../autopilot/autopilot-view'
import { useMessages } from '../../composables/use-i18n'
import { formatTime, formatWhen } from '../../util/format'
import AutopilotTicketRow from './AutopilotTicketRow.vue'

const props = defineProps<{ row: RecentRow }>()

const t = useMessages()

const tone = computed(() => resultTone(props.row.result))
const span = computed(() => `${formatTime(props.row.start)} – ${formatTime(props.row.end)}`)
</script>

<template>
  <AutopilotTicketRow :label="row.label">
    <span class="status" :class="tone"
      ><span v-if="tone" class="status-dot" aria-hidden="true"></span
      ><span :class="{ 'status-word': tone }">{{ t.status.autopilotRun[row.result] }}</span></span
    >
    <time :datetime="new Date(row.end).toISOString()" :title="span">{{ formatWhen(row.end) }}</time>
  </AutopilotTicketRow>
</template>
