<script setup lang="ts">
import { computed, ref, useTemplateRef, onMounted } from 'vue'
import { useWorkflowRunsStore } from '../../../stores/workflow-runs'
import { useViewStore } from '../../../stores/view'
import { useMessages } from '../../../composables/use-i18n'
import { nodeStatuses } from '../../../workflows/run-report'
import WorkflowCanvas from '../WorkflowCanvas.vue'
import RunControls from './RunControls.vue'
import RunInspector from './RunInspector.vue'

const props = defineProps<{ runId: string; active: boolean; embedded?: boolean }>()
defineEmits<{ close: [] }>()
const store = useWorkflowRunsStore()
const view = useViewStore()
const t = useMessages()
const l = computed(() => t.value.workflows.monitor)
const canvas = useTemplateRef('canvas')
const selectedId = ref<string>()
const snapshot = ref<number>()
const item = computed(() => store.items.find((entry) => entry.run.runId === props.runId))
const run = computed(() => item.value?.run)
const point = computed(() => run.value?.checkpoints.at(snapshot.value ? snapshot.value - 1 : -1))
const history = computed(() => run.value && { present: run.value.definition, past: [], future: [] })
const statuses = computed(() => (point.value ? nodeStatuses(point.value.state, t.value.workflows) : {}))
function openPane() {
  if (!run.value) return
  void view.open({ kind: 'workflowRun', runId: props.runId, title: run.value.definition.name })
}
onMounted(() => {
  if (!item.value) void store.refresh()
})
</script>
<template>
  <section class="run-monitor" :aria-label="l.title">
    <div class="bar">
      <button class="button quiet" type="button" @click="$emit('close')">{{ embedded ? l.close : l.return }}</button>
      <template v-if="run && point">
        <strong>{{ run.definition.name }} · {{ l.source }} {{ run.definition.version }}</strong>
        <span class="status" role="status"
          >{{ snapshot ? l.snapshot + ' ' + snapshot : l.live }} ·
          {{ t.workflows.canvas.simulation.states[point.state.status] }}</span
        >
        <button v-if="snapshot" type="button" class="button" @click="snapshot = undefined">{{ l.live }}</button>
        <button v-if="!embedded" class="button" type="button" @click="openPane">{{ l.workspace }}</button>
        <button v-else class="button" type="button" @click="view.navigate({ type: 'workflows', run: runId })">
          {{ l.title }}
        </button>
      </template>
    </div>
    <div class="bar" v-if="run && point"><RunControls :run="run" :point="point" /></div>
    <p role="alert" v-if="store.problem">{{ l.errors[store.problem] }}</p>
    <p role="alert" v-if="point?.blockedBy">{{ l.errors[point.blockedBy] }}</p>
    <WorkflowCanvas
      v-if="history && point && item"
      ref="canvas"
      :history="history"
      :editable="false"
      :active="active"
      :statuses="statuses"
      v-model:selected-id="selectedId"
    >
      <template #inspector
        ><RunInspector :item="item" :point="point" @focus="canvas?.focusElement($event)" @select="snapshot = $event"
      /></template>
    </WorkflowCanvas>
    <p role="status" v-else>{{ l.errors.missing }}</p>
  </section>
</template>
<style scoped>
.run-monitor {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.bar {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 12px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--line);
  font-size: var(--text-m);
  overflow: auto;
  max-height: 28%;
}
.status {
  color: var(--accent);
  font-weight: 600;
  margin-right: auto;
}
p {
  padding: 6px 12px;
  margin: 0;
  color: var(--amber);
}
</style>
