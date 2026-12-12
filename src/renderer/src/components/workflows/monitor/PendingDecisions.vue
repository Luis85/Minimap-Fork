<script setup lang="ts">
import { computed } from 'vue'
import WorkflowDecision from '../decisions/WorkflowDecision.vue'
import { readDecisionId } from '../../../../../shared/workflows/decision'
import { useWorkflowRunsStore } from '../../../stores/workflow-runs'
import type { WorkflowCheckpoint, WorkflowRun } from '../../../../../shared/workflows/journal'
const props = defineProps<{ run: WorkflowRun; point: WorkflowCheckpoint }>()
const store = useWorkflowRunsStore()
const state = computed(() => props.point.state)
const live = computed(
  () =>
    props.point.sequence === props.run.checkpoints.length &&
    !['completed', 'stopped', 'cancelled'].includes(state.value.status)
)
</script>
<template>
  <template v-if="live">
    <template v-for="p in state.pending" :key="p.invocationId">
      <WorkflowDecision
        v-if="p.status === 'waiting' && p.questionId && readDecisionId(p.questionId)"
        :run="run"
        :invocation-id="p.invocationId"
        :question-id="p.questionId"
        :busy="store.busy || state.status === 'paused'"
        @answer="
          store.change({
            runId: run.runId,
            sequence: point.sequence,
            kind: 'answer',
            invocationId: p.invocationId,
            questionId: p.questionId ?? '',
            answer: $event.answer
          })
        "
      />
    </template>
  </template>
</template>
