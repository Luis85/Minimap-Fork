<script setup lang="ts">
import { computed } from 'vue'
import type { WorkflowDefinition } from '../../../../../shared/workflows/model'
import { workflowObjects, workflowAreas, workflowSignals } from '../../../../../shared/studio/ecs-workflow'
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
const triggers = computed(() => messages.value.workflows.monitor.triggers)
const links = computed(() => {
  const index = new Map(items.value.map((item) => [item.id, item]))
  return workflowSignals(props.definition, props.environment ?? '').map((link) => ({
    ...link,
    item: index.get(link.id)
  }))
})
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
  <details v-if="links.length" data-workflow-signals>
    <summary>{{ t.events }} · {{ links.length }}</summary>
    <p>{{ t.eventPreview }}</p>
    <ul>
      <li v-for="{ id, item, role, source } in links" :key="item?.key ?? id">
        <button type="button" class="button" :title="t.locate" @click="emit('locate', id)">
          {{ item?.name || id }}
        </button>
        <div>{{ triggers[role] }} · {{ triggers[source.kind] }}</div>
        <small v-if="source.events?.length">{{ source.events.join(' · ') }}</small>
        <small v-if="source.minutes">{{ source.minutes }} {{ triggers.minutes }}</small>
        <small v-if="source.missed">{{ triggers.missed }} · {{ triggers[source.missed] }}</small>
      </li>
    </ul>
  </details>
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
