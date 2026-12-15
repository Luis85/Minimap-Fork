<script setup lang="ts">
import { computed, ref, watch, useTemplateRef, nextTick } from 'vue'
import { useReviewChatStore } from '../../stores/review-chat'
import { useReviewActionsStore } from '../../stores/review-actions'
import { useInboxStore } from '../../stores/inbox'
import { useMessages } from '../../composables/use-i18n'
import { useWorkflowNavigationStore } from '../../stores/workflow-navigation'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { nameOf } from '../../agent-inbox/threads'
import { formatTime, formatWait } from '../../util/format'
import { useNow } from '../../composables/use-now'
import { anchorName } from '../../workflow/ticket-notes'
import type { ReviewNote } from '../../../../shared/workflow/review-notes'
import ReviewNoteStatus from './ReviewNoteStatus.vue'
import InboxMessageDeliveries from '../agent-inbox/InboxMessageDeliveries.vue'

const store = useReviewChatStore()
const inbox = useInboxStore()
const board = useWorkflowStateStore()
const navigation = useWorkflowNavigationStore()
const t = useMessages()
const words = computed(() => t.value.workflow.reviewChat)
const compose = computed(() => t.value.inbox.chatWrites)
const now = useNow()
const panel = useTemplateRef('panel')
const area = useTemplateRef('area')
const path = computed(() => store.selected?.path ?? '')
const thread = computed(() => store.thread(path.value))
const waiting = computed(() => store.waiting(path.value))
const actions = useReviewActionsStore()
const returned = computed(() => {
  const receipt = actions.receipts.get(path.value)
  return receipt?.kind === 'return'
    ? receipt.time
    : thread.value?.events.findLast((event) => event.note.status === 'handedOff')?.at
})
const recipients = computed(() =>
  inbox.recipients.filter(
    (profile) =>
      (profile.activation !== 'disabled' || profile.provider === 'mailbox') &&
      (!thread.value?.participants || thread.value.participants.includes('agent:' + profile.id))
  )
)
const name = (id: string) => nameOf(id, inbox.recipients, t.value.inbox.owner)
const failed = ref(false)
const draft = computed(() => store.drafts.get(path.value) ?? thread.value?.pending ?? { body: '', recipient: '' })
const body = computed({
  get: () => draft.value.body,
  set: (body: string) => store.drafts.set(path.value, { body, recipient: draft.value.recipient })
})
const recipient = computed({
  get: () => draft.value.recipient,
  set: (recipient: string) => store.drafts.set(path.value, { body: draft.value.body, recipient })
})
const busy = computed(() => store.busy.has(path.value))
const unavailable = computed(() => store.failed.has(path.value) || inbox.unavailable)
const canSend = computed(
  () =>
    !unavailable.value &&
    !busy.value &&
    body.value.trim() &&
    recipients.value.some((item) => 'agent:' + item.id === recipient.value)
)
const timeline = computed(() => {
  const notes = thread.value?.events.map((event) => ({ key: event.key, at: event.at, note: event.note })) ?? []
  const messages =
    thread.value?.messages.map((message) => ({ key: message.id, at: Date.parse(message.createdAt), message })) ?? []
  return [...notes, ...messages].sort((a, b) => a.at - b.at)
})
function question(id: string | null) {
  return thread.value?.messages.find((item) => item.id === id)?.body
}
function jump(note: ReviewNote, line = false) {
  store.origin = { path: path.value, note, line }
  navigation.openReview(path.value)
  store.close()
}
watch(
  () => store.selected,
  () => {
    failed.value = false
  }
)
let focused: typeof store.selected
watch(
  [() => store.selected, timeline] as const,
  async ([selected]) => {
    if (!selected || selected === focused) return
    await nextTick()
    if (store.selected !== selected) return
    const target = Array.from(panel.value?.querySelectorAll<HTMLElement>('[data-event]') ?? []).find(
      (item) => item.dataset['event'] === selected.key
    )
    if (target || !selected.key) {
      focused = selected
      ;(target ?? area.value)?.focus()
    }
  },
  { immediate: true }
)
async function send() {
  if (!canSend.value) return
  const active = path.value
  const sent = await store.send(active, recipient.value, body.value.trim())
  if (active === path.value) failed.value = !sent
}
</script>
<template>
  <section v-if="store.selected" ref="panel" class="review-chat" :aria-label="words.chat">
    <header>
      <strong>{{ words.chat }}</strong
      ><button type="button" class="button quiet close-review-chat" @click="store.close()">
        {{ store.paused ? words.resume : t.workflow.ticketNotes.cancel }}
      </button>
    </header>
    <code>{{ path }}</code>
    <p v-if="unavailable" role="alert">
      {{ words.unavailable }} <button type="button" @click="store.refresh(path)">{{ words.retry }}</button>
    </p>
    <div class="history">
      <p v-if="thread?.chatId && !thread.participants && inbox.loaded" role="alert">{{ words.unavailable }}</p>
      <p v-if="!timeline.length && !unavailable">{{ words.empty }}</p>
      <article v-for="row in timeline" :key="row.key" :data-event="row.key" tabindex="-1">
        <time>{{ formatTime(row.at) }}</time>
        <template v-if="'note' in row">
          <strong>{{ anchorName(row.note.anchor) }}</strong>
          <ReviewNoteStatus :note="row.note" :stale="false" />
          <p>{{ row.note.text }}</p>
          <code>{{ words.stand }} · {{ row.note.revision }}</code>
          <div v-if="!store.paused && board.tickets.some((item) => item.path === path)" class="links">
            <button type="button" @click="jump(row.note)">{{ words.origin }}</button>
            <button type="button" v-if="row.note.anchor.kind === 'lines'" @click="jump(row.note, true)">
              {{ words.line }}
            </button>
          </div>
        </template>
        <template v-else>
          <strong>{{ name(row.message.from) }} → {{ row.message.to.map(name).join(', ') }}</strong>
          <small v-if="returned">{{ row.at > returned ? words.after : words.before }}</small>
          <blockquote v-if="question(row.message.replyTo)">
            {{ words.reply }} · {{ question(row.message.replyTo) }}
          </blockquote>
          <p>{{ row.message.body }}</p>
          <small v-if="waiting.some((item) => item.id === row.key)"
            >{{ words.pending }} · {{ formatWait(row.at, now) }}</small
          >
          <InboxMessageDeliveries :message="row.message" />
        </template>
      </article>
    </div>
    <form @submit.prevent="send">
      <label
        >{{ compose.recipient
        }}<select v-model="recipient" :disabled="busy">
          <option value="">—</option>
          <option v-for="item in recipients" :key="item.id" :value="'agent:' + item.id">{{ item.name }}</option>
        </select></label
      >
      <label
        >{{ words.ask }} <span v-if="body">{{ compose.draft }}</span
        ><textarea ref="area" v-model="body" :disabled="busy" maxlength="65536" rows="3" />
      </label>
      <p v-if="failed || thread?.pending" role="alert">{{ words.failed }}</p>
      <button type="submit" class="button primary" :disabled="!canSend">{{ compose.send }}</button>
    </form>
  </section>
</template>
<style scoped>
.review-chat {
  display: flex;
  flex-direction: column;
  min-height: 0;
  gap: 8px;
  flex: 1;
  padding: 12px;
  overflow-wrap: anywhere;
  font-size: var(--text-m);
}
header,
.links {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
.history {
  overflow: auto;
  min-height: 0;
  flex: 1;
}
article {
  border-top: 1px solid var(--line);
  padding: 10px 4px;
  display: grid;
  gap: 5px;
}
article:focus {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
p,
blockquote {
  white-space: pre-wrap;
  user-select: text;
  margin: 0;
  line-height: 1.55;
}
blockquote {
  border-left: 2px solid var(--line);
  padding-left: 6px;
}
time,
code,
small,
blockquote {
  font-size: var(--text-s);
  color: var(--muted);
}
.links button {
  background: none;
  color: var(--accent);
  border: 0;
  padding: 4px 0;
  font: inherit;
  cursor: pointer;
}
form,
label {
  display: grid;
  gap: 5px;
  min-width: 0;
}
form {
  border-top: 1px solid var(--line);
  padding-top: 8px;
}
textarea,
select {
  box-sizing: border-box;
  min-width: 0;
  width: 100%;
  font: inherit;
  color: var(--text);
  background: var(--base);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-s);
  padding: 6px;
}
[role='alert'] {
  color: var(--red);
}
</style>
