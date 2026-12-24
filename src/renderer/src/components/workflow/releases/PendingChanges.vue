<script setup lang="ts">
/** Die gesammelten Züge am Fuß der Planungsfläche (D16): ihre Zahl, „Verwerfen“ und „Speichern …“. */
import { computed } from 'vue'
import { useMessages } from '../../../composables/use-i18n'
import { useReleasePlanningStore } from '../../../stores/release-planning'
import { useWorkflowDialogsStore } from '../../../stores/workflow-dialogs'

const planning = useReleasePlanningStore()
const dialogs = useWorkflowDialogsStore()
const t = useMessages()
const words = computed(() => t.value.workflow.releases.planning)
</script>

<template>
  <div class="pending-changes">
    <p role="status">
      <strong>{{ words.changes(planning.moves.length) }}</strong>
      <span class="files">{{ words.files(planning.changes.length) }}</span>
    </p>
    <button type="button" class="button quiet" @click="planning.discard">{{ words.discard }}</button>
    <button type="button" class="button primary" @click="dialogs.show({ kind: 'save-releases' })">
      {{ words.save }}
    </button>
  </div>
</template>

<style scoped>
.pending-changes {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  padding: 8px 8px 8px 14px;
  background: var(--accent-bg);
  border: 1px solid var(--line-accent);
  border-radius: var(--radius-l);
}

p {
  display: flex;
  flex: 1;
  align-items: baseline;
  gap: 10px;
  margin: 0;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.files {
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
