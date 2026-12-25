<script setup lang="ts">
/** Wie weit der Autopilot mit einem Pull Request ist; zurücknehmen lässt er sich, bis ein Rechner anfängt. */
import type { Handover } from '../../../../shared/pull-request-handover'
import { statusClass } from '../../sessions/status'
import { useRemoteText } from '../composables/use-remote-text'

defineProps<{ state: Handover; allowed: boolean; locked: boolean }>()
defineEmits<{ back: [] }>()
const t = useRemoteText()
const statuses = { queued: 'free', running: 'running', question: 'needs-you' } as const
</script>

<template>
  <span class="status-label" :class="statusClass(statuses[state])" role="status"
    ><span class="status-dot" /><span class="status-word">{{ t.autopilot.state[state] }}</span></span
  >
  <button
    v-if="state === 'queued' && allowed"
    type="button"
    class="button back"
    :disabled="locked"
    @click="$emit('back')"
  >
    {{ t.autopilot.takeBack }}
  </button>
</template>

<style scoped>
.back {
  flex: none;
}
</style>
