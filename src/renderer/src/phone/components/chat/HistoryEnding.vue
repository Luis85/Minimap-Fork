<script setup lang="ts">
/** Am Ende des Verlaufs, wie der letzte Lauf ausging, und bei offenem Ausgang, wie es weitergeht. */
import { computed } from 'vue'
import type { RemoteView } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ view: RemoteView }>()
const t = useRemoteText()
const ending = computed(() => {
  const end = props.view.ending
  if (!end) return undefined
  const words = t.value.ending
  return [words[end.kind], end.reason && words.reason[end.reason]].filter(Boolean).join(' · ')
})
/**
 * Bei offenem Ausgang, dass der Auftrag ausgeführt sein kann, und wie es weitergeht (remote-control/223); das auch, wenn
 * Minimap selbst abbrach, wegen der Größe (153) oder weil sich der Agent nicht mehr rührte (445).
 */
const afterwards = computed(() => {
  const end = props.view.ending
  const { maybeDone, goesOn } = t.value.ending
  if (end?.reason === 'output-limit' || end?.reason === 'timeout') return props.view.writable ? goesOn : undefined
  if (end?.kind !== 'unknown') return undefined
  return props.view.writable ? `${maybeDone} ${goesOn}` : maybeDone
})
</script>

<template>
  <p v-if="ending" class="ending" :class="{ 'text-error': view.ending?.kind !== 'interrupted' }">{{ ending }}</p>
  <p v-if="afterwards" class="afterwards">{{ afterwards }}</p>
  <p v-if="view.unanswered" data-slot="unanswered" class="afterwards">{{ t.ending.unanswered }}</p>
</template>

<style scoped>
.ending {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
}

.afterwards {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
