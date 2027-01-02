<script setup lang="ts">
/** Wann eine Nachricht ankam (remote-control/310): zu sehen kurz, für Vorleser mit Datum. Der Zeitpunkt kommt vom Rechner. */
import { computed } from 'vue'
import { useNow } from '../../../composables/use-now'
import { formatMoment, formatTime } from '../../../util/format'

const { at } = defineProps<{
  at: number
  /** Nur vorgelesen: Die Zeit steht schon oben an der ersten Antwort. */
  spoken?: boolean
}>()
const now = useNow()
const shown = computed(() => formatMoment(at, now.value))
</script>

<template>
  <time
    :datetime="new Date(at).toISOString()"
    class="flex-none text-(length:--text-s) leading-[normal] whitespace-nowrap text-muted"
  >
    <span v-if="!spoken" aria-hidden="true" class="inline-block first-letter:uppercase">{{ shown }}</span>
    <span class="visually-hidden">{{ formatTime(at) }}</span>
  </time>
</template>
