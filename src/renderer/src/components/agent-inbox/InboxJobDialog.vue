<script setup lang="ts">
import { computed, ref } from 'vue'
import { type InboxMessage } from '../../../../shared/agent-inbox/model'
import { jobCommand, type JobAction, type JobSummary, type JobResult } from '../../../../shared/agent-inbox/jobs'
import { useMessages } from '../../composables/use-i18n'
import { useInboxStore } from '../../stores/inbox'
import { api } from '../../app/api'
import { inboxRequest } from '../../agent-inbox/ipc'
import ModalDialog from '../ui/ModalDialog.vue'

const props = defineProps<{
  job: JobSummary
  message: InboxMessage
  title: string
  from: string
  to: string
  archived: boolean
}>()
const emit = defineEmits<{
  changed: [job: JobSummary]
  open: [threadId: string, messageId: string]
  close: []
  refresh: []
}>()
const store = useInboxStore()
const t = useMessages()
const waitingCondition = computed(() => {
  const mode = props.message.continuation
  return mode && mode !== 'none' && props.job.state !== 'completed' ? mode : undefined
})
const words = computed(() => t.value.inboxJobs)
const kind = ref<JobAction['kind']>('complete')
const target = ref('')
const note = ref('')
const confirmed = ref(false)
const error = ref<Extract<JobResult, { reason: string }>['reason']>()
const busy = ref(false)
const revision = props.job.revision
const pending = computed(() =>
  props.job.decision && !props.job.decision.notificationId ? props.job.decision : undefined
)
const editable = computed(
  () => !props.archived && ['queued', 'declined', 'blocked', 'question'].includes(props.job.state)
)
const targets = computed(() =>
  store.profiles.filter((agent) => {
    const id = 'agent:' + agent.id
    if (props.message.to.includes(id) || id === props.message.from) return false
    if (agent.activation === 'disabled' && agent.provider !== 'mailbox') return false
    return (
      props.message.from === 'human:owner' ||
      store.profiles.some((sender) => 'agent:' + sender.id === props.message.from && sender.allowedTargets.includes(id))
    )
  })
)
const valid = computed(
  () => !!pending.value || (!!note.value.trim() && (kind.value !== 'reassign' || (!!target.value && confirmed.value)))
)
function jump() {
  const decision = props.job.decision
  if (decision?.replacementThread && decision.replacementId)
    emit('open', decision.replacementThread, decision.replacementId)
}
const decisionLabel = computed(() => {
  const decision = props.job.decision
  return decision ? words.value.outcome[decision.action.kind] + ' · ' + decision.action.note : undefined
})
const targetOptions = computed(() => {
  const choices = targets.value.map((agent) => ({ name: agent.name, id: 'agent:' + agent.id }))
  return choices.length ? choices : [{ name: words.value.missing, id: '' }]
})
const submitLabel = computed(() => (pending.value ? words.value.retry : words.value.apply))
const canApply = computed(() => editable.value && valid.value && !busy.value)
const errors = computed(() => (error.value ? words.value.error[error.value] : undefined))
const replacement = computed(() => props.job.decision?.replacementId)
function actionForJob(): JobAction {
  return (
    pending.value?.action ??
    (kind.value === 'reassign'
      ? { kind: kind.value, target: target.value, note: note.value, confirmed: true }
      : { kind: kind.value, note: note.value })
  )
}
async function apply() {
  if (!canApply.value) return
  const action = actionForJob()
  busy.value = true
  const command = { deliveryId: props.job.deliveryId, revision: pending.value?.revision ?? revision, action }
  const result = await inboxRequest(jobCommand, command, api.inboxJobs.change, {
    invalid: { reason: 'invalid_input' },
    failed: { reason: 'unavailable' }
  })
  busy.value = false
  if ('reason' in result) {
    error.value = result.reason
    emit('refresh')
  } else emit('changed', result.value)
}
</script>
<template>
  <ModalDialog
    class="modal-dialog job-dialog"
    :busy="busy"
    aria-labelledby="job-title"
    return-focus
    @close="emit('close')"
  >
    <header>
      <h1 id="job-title">{{ title }}</h1>
      <span>{{ words.state[job.state] }}</span>
    </header>
    <div class="body">
      <div>{{ from }} → {{ to }}</div>
      <p>{{ message.body }}</p>
      <div v-if="job.summary">
        <strong>{{ words.conditions[job.summary.condition] }}</strong>
        <button
          v-for="(id, index) in job.summary.results"
          :key="id"
          class="button quiet"
          @click="emit('open', job.threadId, id)"
        >
          {{ words.result }} {{ index + 1 }}
        </button>
      </div>
      <p v-else-if="waitingCondition">{{ words.waiting }} · {{ words.conditions[waitingCondition] }}</p>
      <p v-if="decisionLabel">{{ decisionLabel }}</p>
      <button class="button quiet" data-origin @click="emit('open', job.threadId, job.messageId)">
        {{ words.origin }}
      </button>
      <button v-if="replacement" class="button quiet" @click="jump">{{ words.next }}</button>
      <p v-if="pending" role="status">{{ words.pending }}</p>
      <fieldset v-else-if="editable" :disabled="busy">
        <label
          >{{ words.title }}
          <select v-model="kind">
            <option v-for="(label, id) in words.action" :key="id" :value="id">{{ label }}</option>
          </select>
        </label>
        <template v-if="kind === 'reassign'">
          <label
            >{{ words.target }}
            <select v-model="target" :disabled="!targets.length">
              <option v-for="agent in targetOptions" :key="agent.id" :value="agent.id">{{ agent.name }}</option>
            </select>
          </label>

          <label class="confirm"><input type="checkbox" v-model="confirmed" />{{ words.confirm }}</label>
        </template>
        <label>{{ words.note }}<textarea v-model="note" rows="3" maxlength="4000" required /></label>
      </fieldset>
      <p v-if="errors" role="alert">{{ errors }}</p>
    </div>
    <footer>
      <button class="button" :disabled="busy" @click="emit('close')">{{ words.close }}</button>
      <button v-if="editable" class="button primary" :disabled="!canApply" data-apply @click="apply">
        {{ submitLabel }}
      </button>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.job-dialog {
  width: min(540px, calc(100vw - 24px));
  max-height: calc(100vh - 32px);
  padding: 0;
}
.job-dialog[open] {
  display: flex;
  flex-direction: column;
}
header,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  flex-wrap: wrap;
}
footer {
  justify-content: flex-end;
}
h1 {
  font-size: var(--text-l);
  margin: 0;
  overflow-wrap: anywhere;
}
.body {
  padding: 18px 20px;
  overflow: auto;
  background: var(--base);
  border-block: 1px solid var(--line);
  overflow-wrap: anywhere;
}
p {
  white-space: pre-wrap;
  max-height: 180px;
  overflow: auto;
}
fieldset {
  display: grid;
  gap: 12px;
  border: 0;
  border-top: 1px solid var(--line);
  margin: 12px 0 0;
  padding: 16px 0 0;
  min-width: 0;
}
label {
  display: grid;
  gap: 6px;
  color: var(--muted);
  font-size: var(--text-m);
}
.confirm {
  display: flex;
  align-items: center;
}
select,
textarea {
  min-width: 0;
  max-width: 100%;
  padding: 8px 10px;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  font: inherit;
}
[role='alert'] {
  color: var(--red);
}
</style>
