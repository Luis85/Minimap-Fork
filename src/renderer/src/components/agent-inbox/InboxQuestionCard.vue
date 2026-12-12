<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AgentProfile, InboxMessage } from '../../../../shared/agent-inbox/model'
import { personalApproval, forwardTargets, type QuestionAction } from '../../../../shared/agent-inbox/questions'
import { referenceKey, type InboxThread } from '../../agent-inbox/threads'
import { useMessages } from '../../composables/use-i18n'
import { useInboxAttentionStore } from '../../stores/inbox-attention'
import InboxQuestionFacts from './InboxQuestionFacts.vue'
import InboxQuestionActionDialog from './InboxQuestionActionDialog.vue'

import AppIcon from '../ui/AppIcon.vue'
import { useInboxPopover } from '../../composables/use-inbox-popover'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import InboxSnooze from './InboxSnooze.vue'
import { useInboxDeferrals } from '../../stores/inbox-deferrals'
const reminders = useInboxDeferrals()
const delivery = useInboxDelivery()
const { id, anchor, move, escape, opened, close } = useInboxPopover()
const props = defineProps<{ message: InboxMessage; thread: InboxThread; profiles: AgentProfile[] }>()
const t = useMessages()
const words = computed(() => t.value.inbox.questions)
const attention = useInboxAttentionStore()
const notes = ref('')
const option = ref<number>()
type Dialog = 'forward' | 'dismiss' | 'advice'
const dialog = ref<Dialog>()
const busy = ref(false)
const failed = ref(false)
const finished = ref(false)
const options = computed(() => props.message.question?.options ?? [])
const references = computed(() =>
  [...props.message.references, ...props.thread.references].filter(
    (reference, index, entries) =>
      entries.findIndex((other) => other.kind === reference.kind && referenceKey(other) === referenceKey(reference)) ===
      index
  )
)
const recipients = computed(() => forwardTargets(props.thread, props.message, props.profiles))
const own = computed(() => option.value === options.value.length)
const ready = computed(
  () => !busy.value && (options.value.length && !own.value ? option.value !== undefined : !!notes.value.trim())
)

const isDecision = computed(() => props.message.kind === 'decision_request')
const heading = computed(() => (isDecision.value ? t.value.inbox.kinds.decision : t.value.inbox.kinds.question))
const answerLabel = computed(() => (isDecision.value ? words.value.decide : words.value.answer))
const canDelegate = computed(
  () => recipients.value.length > 0 && !personalApproval(props.message, delivery.snapshot.deliveries)
)
const actionFailed = computed(() => failed.value && !dialog.value)

function show(next: Dialog): void {
  close()
  failed.value = false
  dialog.value = next
}

function answer(next: boolean) {
  if (!ready.value) return
  void act({ kind: 'answer', option: own.value ? undefined : option.value, note: notes.value }, next)
}

async function act(action: QuestionAction['action'], next = false): Promise<void> {
  if (busy.value || finished.value) return
  busy.value = true
  failed.value = false
  const result = await attention.act({ threadId: props.thread.id, messageId: props.message.id, action })
  failed.value = 'reason' in result
  if (!failed.value) {
    dialog.value = undefined
    finished.value = action.kind !== 'advice'
    if (action.kind === 'answer') {
      attention.continueReview = next
      if (next) attention.nextAction(props.message.id)
    }
  }
  busy.value = false
}
</script>

<template>
  <InboxSnooze
    v-if="reminders.entries[message.id]"
    :thread-id="thread.id"
    :message-id="message.id"
    :until="reminders.entries[message.id]"
  />
  <section v-else-if="!finished" class="inbox-question">
    <header class="ask-head">
      <strong>{{ heading }}</strong>
      <span v-if="message.question?.priority">{{ words.priority[message.question.priority] }}</span>
      <span class="status-needs-you status-word">
        <span class="status-dot" aria-hidden="true" />
        {{ t.inbox.states.needs }}
      </span>
    </header>
    <InboxQuestionFacts :question="message.question" :references="references" />
    <fieldset v-if="options.length" :aria-label="words.options" class="options">
      <label v-for="(label, index) in options" :key="index">
        <input v-model="option" type="radio" :name="'question-' + message.id" :value="index" :disabled="busy" />
        <span>{{ label }}</span>
      </label>
      <label v-if="!isDecision">
        <input
          v-model="option"
          type="radio"
          :name="'question-' + message.id"
          :value="options.length"
          :disabled="busy"
        />
        <span>{{ words.own }}</span>
      </label>
    </fieldset>
    <textarea
      v-model="notes"
      rows="2"
      maxlength="8000"
      :aria-label="own ? words.own : words.note"
      :placeholder="own ? words.own : words.note"
      :disabled="busy"
    />
    <div class="ask-actions">
      <button
        class="button"
        type="button"
        :class="{ primary: !attention.continueReview }"
        :disabled="!ready"
        @click="answer(false)"
      >
        {{ answerLabel }}
      </button>
      <button
        class="button"
        type="button"
        :class="{ primary: attention.continueReview }"
        :disabled="!ready"
        @click="answer(true)"
      >
        {{ isDecision ? words.decideNext : words.answerNext }}
      </button>
      <div class="secondary" @keydown.esc="escape">
        <InboxSnooze :thread-id="thread.id" :message-id="message.id" />
        <button
          class="icon-button"
          ref="trigger"
          type="button"
          :aria-label="words.more"
          :disabled="busy"
          :popovertarget="id"
          :style="`anchor-name: ${anchor}`"
        >
          <AppIcon name="more" />
        </button>
        <div
          ref="panel"
          :id="id"
          popover="auto"
          class="question-menu"
          :style="`position-anchor: ${anchor}`"
          @toggle="opened"
          @keydown.up="move"
          @keydown.down="move"
        >
          <button class="button quiet" type="button" :disabled="!canDelegate" @click="show('advice')">
            {{ words.advice }}
          </button>
          <button class="button quiet" type="button" :disabled="!canDelegate" @click="show('forward')">
            {{ words.forward }}
          </button>
          <button class="button quiet" type="button" @click="show('dismiss')">{{ words.dismiss }}</button>
        </div>
      </div>
    </div>
    <p v-if="actionFailed" role="status">{{ t.inbox.chatWrites.failed }}</p>
    <InboxQuestionActionDialog
      v-if="dialog"
      :kind="dialog"
      :question="message"
      :recipients="recipients"
      :profiles="profiles"
      :busy="busy"
      :failed="failed"
      @close="dialog = undefined"
      @send="act"
    />
  </section>
</template>

<style scoped>
.inbox-question {
  margin-top: 10px;
  padding: 12px 14px;
  background: var(--amber-bg);
  border: 1px solid var(--amber-line-strong);
  border-radius: var(--radius-l);
}
.ask-head,
.ask-actions {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
}
.ask-head {
  justify-content: space-between;
}
.ask-head .status-word {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.options {
  display: grid;
  gap: 6px;
  padding: 0;
  margin: 10px 0;
  border: 0;
}
.options label {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 6px 8px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
textarea {
  width: 100%;
  margin-top: 8px;
  resize: vertical;
}
.ask-actions {
  margin-top: 10px;
}
p {
  margin: 8px 0 0;
}
.secondary {
  display: flex;
  align-items: center;
  margin-left: auto;
}
.question-menu {
  position: fixed;
  inset: auto;
  position-area: top span-left;
  position-try-fallbacks: flip-block;
  position-try-order: most-height;
  max-height: calc(100% - 10px);
  overflow: auto;
  overscroll-behavior: contain;
  margin: 4px 0 4px auto;
  padding: 4px;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.question-menu:popover-open {
  display: grid;
}
.question-menu button {
  justify-content: flex-start;
}
.options label:has(:checked) {
  background: var(--selected);
  border-color: var(--line-accent);
}
.options label:has(:focus-visible) {
  outline: 2px solid var(--accent);
}
.ask-actions > .button {
  font-size: var(--text-m);
  padding: 4px 8px;
}
</style>
