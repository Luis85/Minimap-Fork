<script setup lang="ts">
import { computed } from 'vue'
import type { WorkflowRun, WorkflowCheckpoint } from '../../../../../shared/workflows/journal'
import type { RunControl } from '../../../../../shared/contract/workflow-runs'
import { useWorkflowRunsStore } from '../../../stores/workflow-runs'
import { useViewStore } from '../../../stores/view'
import { useDialogsStore } from '../../../stores/dialogs'
import { useMessages } from '../../../composables/use-i18n'
const props = defineProps<{ run: WorkflowRun; point: WorkflowCheckpoint }>()
const store = useWorkflowRunsStore()
const view = useViewStore()
const dialogs = useDialogsStore()
const t = useMessages()
const l = computed(() => t.value.workflows.monitor)
const live = computed(() => props.run.checkpoints.length === props.point.sequence)
const ended = computed(() => ['completed', 'stopped', 'cancelled'].includes(props.point.state.status))
const repeat = computed(() => ended.value || ['failed', 'rejected'].includes(props.point.state.status))
const reference = computed(() => ({ runId: props.run.runId, sequence: props.point.sequence }))
async function ask(input: RunControl) {
  if (input.kind === 'answer') return
  const labels = l.value
  const action =
    input.kind === 'reconcile'
      ? input.outcome === 'completed'
        ? labels.succeeded
        : labels.failed
      : labels.kinds[input.kind]
  const body =
    labels.source +
    ' ' +
    props.run.definition.version +
    ' · ' +
    labels.snapshot +
    ' ' +
    input.sequence +
    '\n' +
    labels.impacts[input.kind]
  if (
    !(await dialogs.confirm({
      title: action,
      action,
      body,
      destructive: ['stop', 'cancel', 'restart', 'retry'].includes(input.kind)
    }))
  )
    return
  const next = await store.change(input)
  if (next && next !== input.runId) await view.navigate({ type: 'workflows', run: next })
}
async function revoke() {
  const plan = props.run.approved
  if (!plan) return
  const labels = l.value
  if (
    await dialogs.confirm({
      title: labels.revoke,
      body: labels.source + ' ' + plan.version + '\n' + labels.impacts.revoke,
      action: labels.revoke,
      destructive: true
    })
  )
    await store.revoke(plan.file)
}
</script>
<template>
  <div class="commands" role="group" :aria-label="l.controls">
    <template v-if="live && !ended">
      <button
        v-for="kind in ['pause', 'resume', 'stop', 'cancel'] as const"
        v-show="
          kind === 'pause' ? point.state.status !== 'paused' : kind !== 'resume' || point.state.status === 'paused'
        "
        :key="kind"
        class="button"
        type="button"
        :disabled="store.busy"
        @click="ask({ ...reference, kind })"
      >
        {{ l.kinds[kind] }}
      </button>
    </template>
    <button
      v-if="live && repeat"
      type="button"
      class="button"
      :disabled="store.busy"
      @click="ask({ ...reference, kind: 'restart' })"
    >
      {{ l.kinds.restart }}
    </button>
    <button type="button" class="button" :disabled="store.busy" @click="ask({ ...reference, kind: 'fork' })">
      {{ l.kinds.fork }}
    </button>
    <button v-if="run.approved" type="button" class="button quiet" :disabled="store.busy" @click="revoke">
      {{ l.revoke }}
    </button>
  </div>
  <template v-if="live">
    <div v-for="p in point.state.pending" :key="p.invocationId">
      <div
        class="commands"
        v-if="p.status === 'unknown' || (ended && (p.status === 'running' || p.status === 'waiting'))"
      >
        <strong>{{ p.nodeId }} · {{ l.reconcile }}</strong>
        <button
          v-for="outcome in ['completed', 'failed'] as const"
          :key="outcome"
          type="button"
          class="button"
          :disabled="store.busy"
          @click="ask({ ...reference, kind: 'reconcile', invocationId: p.invocationId, outcome })"
        >
          {{ outcome === 'completed' ? l.succeeded : l.failed }}
        </button>
      </div>
      <button
        v-if="!ended && (p.status === 'failed' || p.status === 'rejected')"
        class="button"
        type="button"
        :disabled="store.busy"
        @click="ask({ ...reference, kind: 'retry', invocationId: p.invocationId })"
      >
        {{ p.nodeId }} · {{ l.retry }}
      </button>
      <div
        class="commands"
        v-if="!ended && p.status === 'waiting' && p.questionId === 'confirm-compensation:' + p.nodeId"
      >
        <strong>{{ p.nodeId }} · {{ l.compensate }}</strong>
        <button
          v-for="answer in ['confirm', 'reject']"
          :key="answer"
          class="button"
          type="button"
          :disabled="store.busy"
          @click="
            store.change({
              ...reference,
              kind: 'answer',
              invocationId: p.invocationId,
              questionId: p.questionId,
              answer
            })
          "
        >
          {{ answer === 'confirm' ? l.confirm : l.reject }}
        </button>
      </div>
    </div>
  </template>
</template>
<style scoped>
.commands {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
</style>
