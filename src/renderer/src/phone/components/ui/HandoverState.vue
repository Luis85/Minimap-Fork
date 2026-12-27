<script setup lang="ts">
/**
 * Wie weit der Autopilot mit einem Pull Request ist; zurücknehmen lässt er sich, bis ein Rechner anfängt. Nach einer Frage
 * geht es erst weiter, wenn der Nutzer es sagt.
 */
import type { Handover } from '../../../../../shared/pull-request-handover'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullLooks } from '../../state-looks'
import StateWord from './StateWord.vue'

defineProps<{ state: Handover; allowed: boolean; locked: boolean }>()
defineEmits<{ back: []; resume: [] }>()
const t = useRemoteText()
</script>

<template>
  <StateWord :look="pullLooks[state]" :text="t.autopilot.state[state]" role="status" />
  <button
    v-if="state === 'queued' && allowed"
    type="button"
    class="button on"
    :disabled="locked"
    @click="$emit('back')"
  >
    {{ t.autopilot.takeBack }}
  </button>
  <button
    v-else-if="state === 'question' && allowed"
    type="button"
    class="button on"
    :disabled="locked"
    @click="$emit('resume')"
  >
    {{ t.autopilot.resume }}
  </button>
</template>

<style scoped>
.on {
  flex: none;
}
</style>
