<script setup lang="ts">
/**
 * Wie weit der Autopilot mit einem Pull Request ist; zurücknehmen lässt er sich, bis ein Rechner anfängt. Nach einer Frage
 * geht es erst weiter, wenn der Nutzer es sagt.
 */
import UButton from '@nuxt/ui/components/Button.vue'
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
  <UButton
    v-if="allowed && state !== 'running'"
    class="flex-none"
    color="neutral"
    variant="outline"
    :disabled="locked"
    @click="state === 'queued' ? $emit('back') : $emit('resume')"
    >{{ state === 'queued' ? t.autopilot.takeBack : t.autopilot.resume }}</UButton
  >
</template>
