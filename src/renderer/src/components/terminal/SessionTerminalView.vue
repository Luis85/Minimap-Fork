<script setup lang="ts">
/** VERSUCH (oberflaechen-architektur/12): das Terminal einer Session als Ansicht; übersetzt den Platz des Rahmens. */
import type { SessionId } from '../../../../shared/brands'
import type { ViewPlace } from '../../frame/staged-view'
import TerminalPane from './TerminalPane.vue'

defineProps<{ id: SessionId; place: ViewPlace }>()
</script>

<template>
  <TerminalPane
    :session-id="id"
    :fullscreen="place.region === 'main' || place.region === 'right'"
    :sidebar-active="place.active"
    :target="place.element"
  />
</template>
