<script setup lang="ts">
/** Der Kreis öffnet „Stand“, die drei Punkte die Aktionen (260, 261, 273). */
import { computed } from 'vue'
import type { ContextReading } from '../data'
import { describeContext } from './words'

const props = defineProps<{ reading: ContextReading; shown?: 'details' | 'actions' | undefined }>()
const emit = defineEmits<{ details: []; actions: [] }>()
const meter = computed(() => describeContext(props.reading))
</script>

<template>
  <UButton
    title="Angaben zum Chat"
    square
    color="neutral"
    :variant="shown === 'details' ? 'soft' : 'ghost'"
    :aria-label="'Angaben zum Chat · Kontext ' + meter.label"
    aria-haspopup="dialog"
    :aria-expanded="shown === 'details'"
    @click="emit('details')"
  >
    <span class="context-ring" aria-hidden="true" :data-state="meter.state" :style="{ '--share': (reading.context ?? 0) + '%' }">{{
      meter.state === 'full' ? '!' : ''
    }}</span>
  </UButton>
  <UButton
    icon="i-lucide-ellipsis"
    color="neutral"
    :variant="shown === 'actions' ? 'soft' : 'ghost'"
    square
    aria-label="Mehr zum Chat"
    title="Mehr zum Chat"
    aria-haspopup="dialog"
    :aria-expanded="shown === 'actions'"
    @click="emit('actions')"
  />
</template>
