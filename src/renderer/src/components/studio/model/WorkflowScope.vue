<script setup lang="ts">
import { workflowAreas } from '../../../../../shared/studio/ecs-workflow'
import { useModelWorkflowMessages } from '../../../composables/use-model-workflow-messages'
const t = useModelWorkflowMessages()
</script>
<template>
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
