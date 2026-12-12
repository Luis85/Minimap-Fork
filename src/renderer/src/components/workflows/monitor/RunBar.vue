<script setup lang="ts">
import { computed } from 'vue'
import { useViewStore } from '../../../stores/view'
import { useMessages } from '../../../composables/use-i18n'
import type { WorkflowCheckpoint, WorkflowRun } from '../../../../../shared/workflows/journal'
defineProps<{
  run: WorkflowRun | undefined
  point: WorkflowCheckpoint | undefined
  snapshot: number | undefined
  embedded: boolean
  runId: string
}>()
defineEmits<{ close: []; live: []; open: [] }>()
const view = useViewStore()
const t = useMessages()
const l = computed(() => t.value.workflows.monitor)
</script>
<template>
  <div class="bar">
    <button class="button quiet" type="button" @click="$emit('close')">{{ embedded ? l.close : l.return }}</button>
    <template v-if="run && point">
      <strong>{{ run.definition.name }} · {{ l.source }} {{ run.definition.version }}</strong>
      <span class="status" role="status"
        >{{ snapshot ? l.snapshot + ' ' + snapshot : l.live }} ·
        {{ t.workflows.canvas.simulation.states[point.state.status] }}</span
      >
      <button v-if="snapshot" type="button" class="button" @click="$emit('live')">{{ l.live }}</button>
      <button v-if="!embedded" class="button" type="button" @click="$emit('open')">{{ l.workspace }}</button>
      <button v-else class="button" type="button" @click="view.navigate({ type: 'workflows', run: runId })">
        {{ l.title }}
      </button>
    </template>
  </div>
</template>
<style scoped>
.status {
  color: var(--accent);
  font-weight: 600;
  margin-right: auto;
}
</style>
