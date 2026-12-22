<script setup lang="ts">
import WorkflowSignals from './WorkflowSignals.vue'
import { computed } from 'vue'
import type { WorkflowDefinition } from '../../../../../shared/workflows/model'
import { workflowObjects, workflowAreas } from '../../../../../shared/studio/ecs-workflow'
import { useMessages } from '../../../composables/use-i18n'
import { useModelWorkflowMessages } from '../../../composables/use-model-workflow-messages'

const props = defineProps<{
  definition: WorkflowDefinition
  environment?: string | undefined
  revision: string
  selected?: string | undefined
}>()
const emit = defineEmits<{ locate: [id: string] }>()
const t = useModelWorkflowMessages()
const messages = useMessages()
const canvas = computed(() => messages.value.workflows.canvas)
const items = computed(() => workflowObjects(props.definition, props.revision))
const selected = computed(() => items.value.find((item) => item.id === props.selected))
</script>
<template>
  <div class="elements">
    <strong>{{ t.components }} · {{ items.length }}</strong>
    <p v-if="!items.length">{{ t.empty }}</p>
    <select
      v-else
      :aria-label="t.components"
      :value="selected?.id ?? ''"
      @change="emit('locate', ($event.target as HTMLSelectElement).value)"
    >
      <option value="" disabled>{{ t.locate }}</option>
      <option v-for="item in items" :key="item.key" :value="item.id">
        {{ item.kind === 'flow' ? canvas.sequence : canvas.kinds[item.kind] }} · {{ item.name || item.id }} ·
        {{ item.id }}
      </option>
    </select>
    <small v-if="selected"
      >{{ definition.id }} / {{ definition.version ?? t.draft }} · {{ revision.slice(0, 8) }} /
      {{ [...selected.path, selected.id].join(' / ') }}</small
    >
  </div>
  <WorkflowSignals
    :definition="definition"
    :environment="environment"
    :items="items"
    @locate="emit('locate', $event)"
  />
  <details>
    <summary>{{ t.scope }}</summary>
    <ul>
      <li v-for="area in workflowAreas" :key="area.id">
        <strong>{{ t[area.id] }}</strong>
        <span v-if="area.id === 'events'"> · {{ t.preview }}</span>
        <span v-else-if="!['library', 'editor', 'publication'].includes(area.id)"> · {{ t.planned }}</span>
        <small>{{ t.source }} · {{ 'src/' + area.source }}</small>
      </li>
    </ul>
  </details>
</template>
<style scoped>
.elements {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
select {
  max-width: 100%;
  padding: 6px;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
}
small {
  display: block;
  color: var(--muted);
  overflow-wrap: anywhere;
}
summary {
  cursor: pointer;
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr));
  gap: 10px;
  list-style: none;
  padding: 0;
}
</style>
