<script setup lang="ts">
/** Der Notstopp der Agenten und das Fortsetzen danach (remote-control/504). */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{
  paused: boolean
  /** Die Pause steht schon als Grund an den Aufträgen. */
  named: boolean
  allowed: boolean
  locked: boolean
}>()
defineEmits<{ halt: [on: boolean] }>()
const t = useRemoteText()
</script>

<template>
  <span v-if="paused && !named" class="text-sm text-muted">{{ t.inbox.why.paused }}</span>
  <UButton v-if="allowed" color="neutral" variant="outline" :disabled="locked" @click="$emit('halt', !paused)">{{
    paused ? t.inbox.resume : t.inbox.emergency
  }}</UButton>
</template>
