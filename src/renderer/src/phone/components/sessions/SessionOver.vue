<script setup lang="ts">
/** Über dem Gespräch: der Chat, der aus ihm gerade beginnt, oder warum etwas nicht ging. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import type { StartProblem } from '../../api/starts'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenOver from '../frame/ScreenOver.vue'
import StartProgress from '../start/StartProgress.vue'

defineProps<{
  /** Ein Blatt liegt darüber und nennt den Grund selbst. */
  covered: boolean
  starting: boolean
  /** Warum der Chat nicht begann. */
  unstarted: StartProblem | undefined
  /** Warum der Rechner die letzte Eingabe nicht annahm. */
  problem: string | undefined
}>()
defineEmits<{ retry: []; understood: []; read: [] }>()
const t = useRemoteText()
</script>

<template>
  <ScreenOver :problem="covered ? undefined : problem">
    <template v-if="starting || (unstarted && !covered)" #start>
      <StartProgress docked :starting="starting" :problem="unstarted" @retry="$emit('retry')">
        <UButton square :icon="X" color="neutral" variant="ghost" :aria-label="t.close" @click="$emit('understood')" />
      </StartProgress>
    </template>
    <UButton square :icon="X" color="neutral" variant="ghost" :aria-label="t.close" @click="$emit('read')" />
  </ScreenOver>
</template>
