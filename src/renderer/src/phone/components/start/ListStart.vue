<script setup lang="ts">
/** Das Eingabefeld unter jeder Liste: Die erste Nachricht beginnt einen neuen Chat. */
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import SessionStart from './SessionStart.vue'

const t = useRemoteText()
const { project, starts } = usePhone()
const { composing, named, starting, problem } = starts
</script>

<template>
  <SessionStart
    v-if="composing"
    :key="project"
    :model-value="starts.written('')"
    :named="named"
    :placeholder="t.newChat"
    :starting="starting"
    :problem="problem"
    @update:model-value="starts.write('', $event)"
    @start="starts.start"
  />
</template>
