<script setup lang="ts">
import { computed } from 'vue'
import type { WorkflowDefinition } from '../../../../../shared/workflows/model'
import { workflowSignals, type workflowObjects } from '../../../../../shared/studio/ecs-workflow'
import { useMessages } from '../../../composables/use-i18n'
import { useModelWorkflowMessages } from '../../../composables/use-model-workflow-messages'
const props = defineProps<{
  definition: WorkflowDefinition
  environment?: string | undefined
  items: ReturnType<typeof workflowObjects>
}>()
const emit = defineEmits<{ locate: [id: string] }>()
const t = useModelWorkflowMessages()
const messages = useMessages()
const triggers = computed(() => messages.value.workflows.monitor.triggers)
const links = computed(() => {
  const index = new Map(props.items.map((item) => [item.id, item]))
  return workflowSignals(props.definition, props.environment ?? '').map((link) => ({
    ...link,
    item: index.get(link.id)
  }))
})
</script>
<template>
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
</template>
<style scoped>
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
