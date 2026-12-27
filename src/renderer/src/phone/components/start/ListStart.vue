<script setup lang="ts">
/** Das Eingabefeld unter jeder Liste, außer der der Projekte: Die erste Nachricht beginnt einen neuen Chat, unter der Inbox eine Unterhaltung. */
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import LetterStart from '../inbox/LetterStart.vue'
import SessionStart from './SessionStart.vue'

const t = useRemoteText()
const { device } = useConnection()
const { navigation, opened, project, starts, groups, target } = usePhone()
const { shown: linked } = target
/** Solange eine Gruppe ihren Namen bekommt, steht dort ihr Feld. */
const { editing } = groups
const { route } = navigation
const { detail } = opened
const { composing, named, starting, problem } = starts
</script>

<template>
  <template v-if="linked" />
  <template v-else-if="route.tab === 'inbox'"><LetterStart v-if="!detail && device.start" /></template>
  <SessionStart
    v-else-if="route.tab !== 'home' && composing && !editing"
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
