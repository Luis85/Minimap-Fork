<script setup lang="ts">
import { useWorkflowRunsStore } from '../../../stores/workflow-runs'
import { useMessages } from '../../../composables/use-i18n'

/** Sagt als Wort, welches Register von Erteilungen der Workflows gerade unlesbar ist (app-rahmen/143); sonst nichts. */
const store = useWorkflowRunsStore()
const t = useMessages()
</script>
<template>
  <p v-if="store.triggersUnreadable" class="notice" role="status">{{ t.workflows.monitor.triggers.unreadable }}</p>
  <p v-if="store.grantsUnreadable" class="notice" role="status">{{ t.workflows.monitor.triggers.grantsUnreadable }}</p>
</template>
<style scoped>
.notice {
  color: var(--red);
}
</style>
