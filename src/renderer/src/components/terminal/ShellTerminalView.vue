<script setup lang="ts">
/** VERSUCH (oberflaechen-architektur/12): das Terminal einer Shell als Ansicht; übersetzt den Platz des Rahmens. */
import type { ViewPlace } from '../../frame/staged-view'
import ShellTerminal from './ShellTerminal.vue'

defineProps<{ id: string; place: ViewPlace }>()
</script>

<template>
  <ShellTerminal
    :shell-id="id"
    :fullscreen="place.region === 'main' || place.region === 'right'"
    :sidebar-active="place.active"
    :target="place.element"
  />
</template>
