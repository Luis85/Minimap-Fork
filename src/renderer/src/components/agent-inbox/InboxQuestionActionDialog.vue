<script setup lang="ts">
import { useInboxActionDrafts } from '../../stores/inbox-action-drafts'
import { useInboxLink } from '../../composables/use-inbox-references'
import { computed } from 'vue'
import type { InboxMessage } from '../../../../shared/agent-inbox/model'
import type { AgentProfile } from '../../../../shared/agent-profiles/model'
import type { QuestionAction } from '../../../../shared/agent-inbox/questions'
import { nameOf } from '../../agent-inbox/threads'
import { useMessages } from '../../composables/use-i18n'
import AppIcon from '../ui/AppIcon.vue'
import InboxMessageBody from './InboxMessageBody.vue'
import ModalDialog from '../ui/ModalDialog.vue'

const props = defineProps<{
  kind: 'forward' | 'advice' | 'dismiss'
  question: InboxMessage
  recipients: string[]
  profiles: AgentProfile[]
  busy: boolean
  failed: boolean
}>()
const emit = defineEmits<{ close: []; jump: [id: string]; send: [action: QuestionAction['action']] }>()
const t = useMessages()
const { follow, linkFailed } = useInboxLink(() => props.question.references, {
  threadId: () => props.question.threadId,
  to(id) {
    emit('close')
    emit('jump', id)
  }
})
const words = computed(() => t.value.inbox.questions)
const draft = useInboxActionDrafts().question(props.question.id, props.kind)
const recipient = draft.recipient(props.recipients[0] ?? '')
const { note, inform } = draft
const ready = computed(
  () => !props.busy && (props.kind !== 'dismiss' ? props.recipients.includes(recipient.value) : !!note.value.trim())
)

function submit(): void {
  if (!ready.value) return
  emit(
    'send',
    props.kind !== 'dismiss'
      ? { kind: props.kind, recipient: recipient.value, note: note.value }
      : { kind: 'dismiss', reason: note.value, inform: inform.value }
  )
}
</script>

<template>
  <ModalDialog
    class="modal-dialog question-action-dialog"
    :busy="busy"
    aria-labelledby="question-action-title"
    return-focus
    @close="emit('close')"
  >
    <header class="dialog-heading">
      <h1 id="question-action-title">
        {{ kind === 'advice' ? words.adviceTitle : kind === 'forward' ? words.forwardTitle : words.dismissTitle }}
      </h1>
      <button
        type="button"
        class="button quiet close"
        :disabled="busy"
        :aria-label="t.sessionDialogs.closeDialog"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <form class="question-action" @submit.prevent="submit">
      <blockquote v-if="kind !== 'dismiss'" class="question-context">
        <bdi>{{ nameOf(question.from, profiles, t.inbox.owner) }}</bdi>
        <InboxMessageBody :message="question" @follow="follow" />
      </blockquote>
      <p v-if="linkFailed" role="status">{{ t.inbox.chatWrites.lost }}</p>
      <label v-if="kind !== 'dismiss'" class="field"
        >{{ words.addressedTo }}
        <select v-model="recipient">
          <option v-for="id in recipients" :key="id" :value="id">{{ nameOf(id, profiles, t.inbox.owner) }}</option>
        </select>
      </label>
      <label class="field"
        >{{ kind !== 'dismiss' ? words.note : words.reason }}
        <textarea v-model="note" :disabled="busy" maxlength="8000" rows="3" autofocus />
      </label>
      <label v-if="kind === 'dismiss'" class="checkbox"
        ><input v-model="inform" type="checkbox" />{{ words.inform }}</label
      >
      <p v-if="failed" role="status">{{ t.inbox.chatWrites.failed }}</p>
      <div class="actions">
        <button type="button" class="button" :disabled="busy" @click="emit('close')">
          {{ t.sessionDialogs.cancel }}
        </button>
        <button type="submit" class="button primary" :disabled="!ready">
          {{ kind === 'advice' ? words.request : kind === 'forward' ? words.forwardAction : words.dismissAction }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
.question-action-dialog {
  width: min(460px, calc(100vw - 24px));
}
.question-action {
  display: grid;
  gap: 12px;
  padding: 14px;
}
.field {
  display: grid;
  gap: 6px;
}
p {
  margin: 0;
  overflow-wrap: anywhere;
}
.question-context {
  color: var(--muted);
  border-inline-start: 3px solid var(--line);
  padding-inline-start: 12px;
  margin: 0;
  min-width: 0;
  max-height: min(35vh, 300px);
  overflow: auto;
}
.checkbox,
.actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.actions {
  justify-content: flex-end;
}
</style>
