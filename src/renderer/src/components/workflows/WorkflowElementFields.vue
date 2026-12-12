<script setup lang="ts">
import { computed } from 'vue'
import type { WorkflowDefinition } from '../../../../shared/workflows/model'
import { changeFlow } from '../../workflows/diagram'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{ doc: WorkflowDefinition; selectedId: string | undefined; editable: boolean }>()
const emit = defineEmits<{ change: [doc: WorkflowDefinition]; open: [id: string] }>()
const t = useMessages()
const labels = computed(() => t.value.workflows.canvas)
const node = computed(() => props.doc.nodes.find((n) => n.id === props.selectedId))
const lane = computed(() => props.doc.lanes.find((l) => l.id === props.selectedId))
const edge = computed(() => props.doc.flows.find((e) => e.id === props.selectedId))
const item = computed(() => node.value ?? lane.value ?? edge.value)
const endpoints = computed(() => {
  const source = props.doc.nodes.find((n) => n.id === edge.value?.sourceId)
  return props.doc.nodes.filter((n) => n.parentId === source?.parentId)
})
function change(patch: { name?: string; laneId?: string | undefined; suggestedAgentId?: string | undefined }) {
  const doc = props.doc
  const update = <T extends { id: string }>(entry: T) =>
    entry.id === props.selectedId ? { ...entry, ...patch } : entry
  emit('change', { ...doc, nodes: doc.nodes.map(update), lanes: doc.lanes.map(update), flows: doc.flows.map(update) })
}
function flow(key: 'sourceId' | 'targetId' | 'condition', value: string) {
  if (edge.value) emit('change', changeFlow(props.doc, edge.value.id, { [key]: value }))
}
</script>
<template>
  <template v-if="item">
    <label class="field"
      ><span class="caption">{{ t.workflows.name }}</span>
      <input
        :value="item.name"
        :disabled="!editable"
        @change="change({ name: ($event.target as HTMLInputElement).value })"
      />
    </label>
    <template v-if="edge">
      <label v-for="key in ['sourceId', 'targetId'] as const" :key="key" class="field">
        <span class="caption">{{ key === 'sourceId' ? labels.from : labels.to }}</span>
        <select
          :value="edge[key]"
          :disabled="!editable"
          @change="flow(key, ($event.target as HTMLSelectElement).value)"
        >
          <option
            v-for="option in endpoints"
            :key="option.id"
            :value="option.id"
            :disabled="
              key === 'sourceId'
                ? option.id === edge.targetId || option.kind === 'end'
                : option.id === edge.sourceId || option.kind === 'start'
            "
          >
            {{ option.name || labels.kinds[option.kind] }} · {{ option.id.slice(-5) }}
          </option>
        </select>
      </label>
      <label class="field"
        ><span class="caption">{{ labels.condition }}</span>
        <input
          :value="edge.condition"
          :disabled="!editable"
          @change="flow('condition', ($event.target as HTMLInputElement).value)"
        />
      </label>
    </template>
    <template v-if="node">
      <button v-if="node.kind === 'subprocess'" type="button" class="button" @click="emit('open', node.id)">
        {{ labels.open }}
      </button>
      <label v-if="doc.lanes.length" class="field"
        ><span class="caption">{{ labels.lane }}</span>
        <select
          :disabled="!editable"
          :value="node.laneId ?? ''"
          @change="change({ laneId: ($event.target as HTMLSelectElement).value || undefined })"
        >
          <option value="">{{ labels.none }}</option>
          <option v-for="l in doc.lanes.filter((l) => l.parentId === node?.parentId)" :key="l.id" :value="l.id">
            {{ l.name || labels.lane }} · {{ l.id.slice(-5) }}
          </option>
        </select>
      </label>
      <p v-if="node.kind === 'agent' && node.agentId" class="hint">{{ labels.assigned }} · {{ node.agentId }}</p>
    </template>
    <label v-if="lane" class="field"
      ><span class="caption">{{ labels.suggestion }}</span>
      <input
        :value="lane.suggestedAgentId"
        :disabled="!editable"
        @change="change({ suggestedAgentId: ($event.target as HTMLInputElement).value.trim() || undefined })"
      />
    </label>
  </template>
</template>
