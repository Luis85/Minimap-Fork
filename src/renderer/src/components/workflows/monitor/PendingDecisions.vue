<script setup lang="ts">
import { computed } from 'vue'
import WorkflowDecision from '../decisions/WorkflowDecision.vue'
import { readDecisionId, type DecisionReceipt } from '../../../../../shared/workflows/decision'
import { readDecisionQuestion } from '../../../../../shared/workflows/decision-question'
import { useMessages } from '../../../composables/use-i18n'
import { taskName } from '../../../workflows/run-report'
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
const t = useMessages()
/** Schritte, die auf eine benannte Entscheidung warten: auf welche, und ob die bisherige Antwort für sie nicht zählt. */
const awaited = computed(() => {
  const { awaitsAnswer, awaitsNewAnswer } = t.value.workflows.monitor
  return state.value.pending.flatMap(({ invocationId, nodeId, status, questionId }) => {
    const asked = status === 'waiting' ? readDecisionQuestion(questionId) : undefined
    if (!asked) return []
    const text = (asked.spent ? awaitsNewAnswer : awaitsAnswer)(asked.interactionId)
    return [{ invocationId, text: taskName(props.run, nodeId) + ' · ' + text }]
  })
})
async function send(
  invocationId: number,
  questionId: string,
  answer: string,
  settle: (receipt: DecisionReceipt) => void
) {
  if (store.busy) {
    settle('refused')
    return
  }
  const confirmed = await store.change({
    runId: props.run.runId,
    sequence: props.point.sequence,
    kind: 'answer',
    invocationId,
    questionId,
    answer
  })
  // Bei abgebrochener Verbindung bleibt der Ausgang offen. Nur eine sichere Ablehnung erlaubt die Korrektur.
  if (confirmed) settle('done')
  else if (!store.problem || store.problem === 'unavailable' || store.problem === 'uncertain') settle('uncertain')
  else settle('refused')
}
</script>
<template>
  <template v-if="live">
    <p v-for="{ invocationId, text } in awaited" :key="invocationId">{{ text }}</p>
    <template v-for="p in state.pending" :key="p.invocationId">
      <WorkflowDecision
        v-if="p.status === 'waiting' && p.questionId && readDecisionId(p.questionId)"
        :run="run"
        :invocation-id="p.invocationId"
        :question-id="p.questionId"
        :busy="store.busy || state.status === 'paused'"
        @answer="(event, settle) => send(p.invocationId, p.questionId ?? '', event.answer, settle)"
      />
    </template>
  </template>
</template>
