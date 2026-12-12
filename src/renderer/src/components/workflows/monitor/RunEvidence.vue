<script setup lang="ts">
import { computed } from 'vue'
import type { WorkflowRun, WorkflowCheckpoint } from '../../../../../shared/workflows/journal'
import EvidenceSession from './EvidenceSession.vue'
import { relativePath } from '../../../../../shared/workflow/paths'
import { useMessages } from '../../../composables/use-i18n'
import { useSessionsStore } from '../../../stores/sessions'
import { useViewStore } from '../../../stores/view'
import { evidenceAt } from '../../../workflows/run-evidence'
import { taskName } from '../../../workflows/run-report'
const props = defineProps<{ run: WorkflowRun; point: WorkflowCheckpoint }>()
const sessions = useSessionsStore()
const view = useViewStore()
const t = useMessages()
const l = computed(() => t.value.workflows.evidence)
const entries = computed(() => evidenceAt(props.run, props.point, sessions.sessions ?? []))
function file(path: string) {
  if (relativePath(path) === path) void view.showFile(path)
}
</script>
<template>
  <details v-if="entries.length" open>
    <summary>{{ l.evidence }}</summary>
    <div v-for="entry in entries" :key="entry.nodeId" class="entry">
      <strong>{{ taskName(run, entry.nodeId) }}</strong>
      <p v-if="entry.recovering" class="hint">{{ l.recovery }}</p>
      <EvidenceSession v-if="entry.prompt" :entry="entry" />
      <template v-for="path in entry.files" :key="path">
        <span v-if="entry.isolated">{{ l.worktree }} · {{ path }}</span>
        <button v-else type="button" class="button quiet" :data-run-file="path" @click="file(path)">{{ path }}</button>
      </template>
    </div>
  </details>
</template>
<style scoped>
.entry {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding-block: 6px;
  overflow-wrap: anywhere;
}
button {
  max-width: 100%;
  height: auto;
  white-space: normal;
  text-align: start;
}
summary {
  cursor: pointer;
  font-weight: 600;
}
</style>
