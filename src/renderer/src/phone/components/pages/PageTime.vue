<script setup lang="ts">
/** Wann die gezeigte Fassung entstand, mit Datum und Uhrzeit. Die Dauer kommt vom Rechner, wie in `AgeWord`. */
import { computed } from 'vue'
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import { formatTime } from '../../../util/format'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ page: Pick<RemotePageRow, 'changedMs' | 'revised'> }>()
const t = useRemoteText()
const when = computed(() => formatTime(Date.now() - props.page.changedMs))
</script>

<template>
  <span>{{ page.revised ? t.reports.updated : t.reports.created }} {{ when }}</span>
</template>
