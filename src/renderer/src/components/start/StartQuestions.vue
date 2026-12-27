<script setup lang="ts">
/**
 * Auch ohne geöffnete Umgebung kann auf der App gezeichnet werden. Die Rückfrage vor dem Neuladen
 * bleibt von der ersten Zeichnung an bereit, selbst wenn das Whiteboard wieder geschlossen ist.
 */
import { useFollowers } from '../../composables/use-followers'
import { useLeaveGuardsStore } from '../../stores/leave-guards'
import { useWindowReloadStore } from '../../stores/window-reload'
import AskDialog from '../dialogs/AskDialog.vue'

const guards = useLeaveGuardsStore()
useFollowers([guards, useWindowReloadStore()])
</script>

<template>
  <slot />
  <AskDialog v-if="guards.asking" :key="guards.asking.id" :ask="guards.asking" />
</template>
