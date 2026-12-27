<script setup lang="ts">
/** Die Wege am unteren Rand eines Pull Requests: ihn übergeben und in seinen Chat, den vorhandenen oder einen neuen. */
import UButton from '@nuxt/ui/components/Button.vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'

defineProps<{
  /** Ob er sich hier übergeben lässt. */
  giving: boolean
  /** Übergeben geht gerade nicht. */
  locked: boolean
  /** Der Chat, in dem man weiterschreibt. */
  chat: RemoteRow | undefined
  /** Das Projekt, in dem ohne ihn ein neuer beginnt. */
  beginIn: string | undefined
  /** Ein neuer Chat kann gerade nicht beginnen. */
  waits: boolean
}>()
defineEmits<{ give: []; open: [chat: RemoteRow]; begin: [projectId: string] }>()
const t = useRemoteText()
</script>

<template>
  <ScreenDock choice>
    <UButton v-if="giving" class="flex-1" color="neutral" variant="outline" :disabled="locked" @click="$emit('give')">{{
      t.autopilot.give
    }}</UButton>
    <UButton v-if="chat" class="flex-1" @click="$emit('open', chat)">{{ t.pulls.enter }}</UButton>
    <UButton v-else-if="beginIn" class="flex-1" :disabled="waits" @click="$emit('begin', beginIn)">{{
      t.pulls.start
    }}</UButton>
  </ScreenDock>
</template>
