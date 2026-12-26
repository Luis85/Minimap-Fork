<script setup lang="ts">
/** Das Eingabefeld unter jeder Liste: Die erste Nachricht beginnt einen neuen Chat, bei den Chats eine Idee. */
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import SessionStart from './SessionStart.vue'

const t = useRemoteText()
const { navigation, project, starts } = usePhone()
const { route } = navigation
const { composing, named, starting, problem } = starts
</script>

<template>
  <SessionStart
    v-if="composing"
    :key="project"
    :model-value="starts.written('')"
    :named="named"
    :placeholder="route.tab === 'chats' ? t.newIdea : undefined"
    :starting="starting"
    :problem="problem"
    @update:model-value="starts.write('', $event)"
    @start="starts.start"
  />
</template>
