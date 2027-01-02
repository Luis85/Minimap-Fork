<script setup lang="ts">
/** Das Eingabefeld unter jeder Liste, außer der der Projekte: Die erste Nachricht beginnt einen neuen Chat, unter der Inbox eine Unterhaltung. */
import { COMPOSER_PLACES } from '../../composer/composer-places'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import LetterStart from '../inbox/LetterStart.vue'
import SessionStart from './SessionStart.vue'

const LIST = COMPOSER_PLACES.list.draft()
const { device } = useConnection()
const { navigation, opened, project, starts, groups, target, inbox } = usePhone()
const { shown: linked } = target
/** Solange eine Gruppe ihren Namen bekommt, steht dort ihr Feld. */
const { editing } = groups
const { route } = navigation
const { detail } = opened
const { composing, named, starting, problem } = starts
</script>

<template>
  <template v-if="linked || (route.tab === 'chats' && inbox.showingAgents.value)" />
  <template v-else-if="route.tab === 'inbox'"><LetterStart v-if="!detail && device.start" /></template>
  <SessionStart
    v-else-if="route.tab !== 'home' && composing && !editing"
    :key="project"
    :model-value="starts.written(LIST)"
    :named="named"
    :starting="starting"
    :problem="problem"
    @update:model-value="starts.write(LIST, $event)"
    @start="starts.start"
  />
</template>
