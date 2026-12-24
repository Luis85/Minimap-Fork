<script setup lang="ts">
/** „Speichern …“ auf der Planungsfläche (D16): der Diff aller Dateien, die die gesammelten Züge ändern. */
import { useReleasePlanningStore } from '../../../stores/release-planning'
import ReleaseDiffDialog from './ReleaseDiffDialog.vue'

const emit = defineEmits<{ close: [] }>()

const planning = useReleasePlanningStore()
</script>

<template>
  <ReleaseDiffDialog :changes="planning.changes" @close="emit('close')" />
</template>
