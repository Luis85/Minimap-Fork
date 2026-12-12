<script setup lang="ts">
import { watch, computed, nextTick, onMounted, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInboxNavigation, inboxShortcut } from '../../composables/use-inbox-navigation'
import type { InboxMessage } from '../../../../shared/agent-inbox/model'
import { useInboxStore } from '../../stores/inbox'
import { useInboxViewStore } from '../../stores/inbox-view'
import AppIcon from '../ui/AppIcon.vue'
import InboxSettings from './InboxSettings.vue'
import InboxJobs from './InboxJobs.vue'
import type { InboxGrant } from '../../../../shared/agent-inbox/access'
import InboxDirectory from './InboxDirectory.vue'
import InboxDeliveryLimits from './InboxDeliveryLimits.vue'
import InboxLiveDelivery from './InboxLiveDelivery.vue'
import InboxMessageDeliveries from './InboxMessageDeliveries.vue'
import InboxConversation from './InboxConversation.vue'
import InboxChatActions from './InboxChatActions.vue'
import InboxComposer from './InboxComposer.vue'
import InboxNewChat from './InboxNewChat.vue'
import InboxProfileDialogs from './InboxProfileDialogs.vue'
import InboxThreadDetails from './InboxThreadDetails.vue'
import InboxThreadList from './InboxThreadList.vue'
import InboxOverview from './InboxOverview.vue'
import InboxToolbar from './InboxToolbar.vue'

const store = useInboxStore()
const memory = useInboxViewStore()
const t = useMessages()
const root = useTemplateRef('root')
const conversation = useTemplateRef('conversation')
const composer = useTemplateRef('composer')
function reply(message: InboxMessage, forward: boolean) {
  void composer.value?.reply(message, forward)
}
const {
  ready,
  state,
  filter,
  selection,
  lists,
  visible,
  diagnostics,
  newChat,
  created,
  changeFilter,
  switchTab,
  select,
  back,
  details
} = useInboxNavigation(root, conversation)
const profileDialog = ref<'list' | 'new'>()
const editId = ref<string>()
const grant = ref<InboxGrant>()
const recipient = ref<string>()
function promote(entry: InboxGrant) {
  grant.value = entry
  profileDialog.value = 'new'
}
function writeTo(actor: string) {
  recipient.value = actor
  newChat.value = true
}
function clearChat() {
  recipient.value = undefined
  newChat.value = false
}
function showRights() {
  memory.configure({ tab: 'settings', section: 'rights' })
}
const slow = ref(false)
const detailRow = computed(() => (state.value.details ? selection.value : undefined))
const empty = computed(() => !store.rows.length && !diagnostics.value.length)
const action = computed(() => {
  const tab = state.value.tab
  if (tab === 'agents') return t.value.inbox.newAgent
  if (tab === 'jobs' && store.recipients.length) return t.value.inbox.view.newJob
  if (tab === 'messages' && !empty.value && store.recipients.length) return t.value.inbox.newChat
  return undefined
})
function profile(id?: string) {
  editId.value = id
  profileDialog.value = id ? 'list' : 'new'
}
function create() {
  if (state.value.tab === 'agents' || !store.recipients.length) profile()
  else newChat.value = true
}
async function openJob(threadId: string, messageId: string) {
  const row = store.rows.find((entry) => entry.thread.id === threadId)
  if (!row) return
  changeFilter(row.thread.lifecycle === 'archived' ? 'archive' : 'all')
  await select({ ...row, key: threadId, target: messageId })
  if (row.thread.messages.some((message) => message.id === messageId && message.schemaVersion === 2)) return
  const block = Array.from(root.value?.querySelectorAll<HTMLElement>('[data-inbox-message]') ?? []).find(
    (el) => el.dataset['inboxMessage'] === messageId
  )
  block?.querySelector<HTMLButtonElement>('.delivery-button')?.click()
}
async function focusSearch() {
  memory.configure({ conversation: false, details: false })
  await nextTick()
  root.value?.querySelector<HTMLInputElement>('.search')?.select()
  root.value?.querySelector<HTMLInputElement>('.search')?.focus()
}
async function move(key: string) {
  const actions = key === 'j' || key === 'k'
  const rows = actions ? lists.value.needs : visible.value
  const index = rows.findIndex((row) => row.key === selection.value?.key)
  const next = rows[index + (key === 'k' || key === 'ArrowUp' ? -1 : 1)]
  if (!next) return
  if (actions && filter.value !== 'needs') changeFilter('needs')
  await select(next)
  if (!next.target && (root.value?.clientWidth ?? 0) >= 800)
    root.value?.querySelector<HTMLElement>('.chat-item[aria-current]')?.focus()
}
function keydown(event: KeyboardEvent) {
  if (!ready.value || state.value.tab !== 'messages') return
  const command = inboxShortcut(event)
  if (!command) return
  event.preventDefault()
  if (command === 'f') void focusSearch()
  else if (command === 'n') create()
  else if (command === 'Escape') void back()
  else if (command === 'End') conversation.value?.end()
  else void move(command)
}
watch(
  ready,
  (loaded) => {
    if (loaded && memory.state.archiveDays) void memory.archiveInactive(selection.value?.thread.id ?? null)
  },
  { immediate: true }
)
let delay: ReturnType<typeof setTimeout> | undefined
onMounted(() => {
  delay = setTimeout(() => {
    slow.value = true
  }, 300)
  root.value?.querySelector('h1')?.focus({ preventScroll: true })
})
onBeforeUnmount(() => clearTimeout(delay))
</script>
<template>
  <div
    ref="root"
    class="inbox"
    @keydown="keydown"
    :style="{ '--list-width': state.width + 'px', '--detail-width': state.detailWidth + 'px' }"
  >
    <InboxToolbar :current="state.tab" :action="ready ? action : undefined" @tab="switchTab" @create="create" />
    <InboxOverview v-if="ready && state.tab === 'messages'" :lists="lists" @choose="changeFilter" />
    <p v-if="memory.failed" class="problem" role="status">{{ t.inbox.view.saveFailed }}</p>
    <div v-if="store.unavailable" class="empty" role="status">{{ t.inbox.unavailable }}</div>
    <template v-else-if="!ready"
      ><div v-if="slow" class="empty" role="status">{{ t.inbox.view.loading }}</div></template
    >
    <InboxSettings v-else-if="state.tab === 'settings'" />
    <InboxJobs v-else-if="state.tab === 'jobs'" @open="openJob" />
    <InboxDirectory
      v-else-if="state.tab === 'agents'"
      @rights="showRights"
      @promote="promote"
      @manage="profileDialog = 'list'"
      @edit="profile"
      @write="writeTo"
    />
    <div v-else-if="empty" class="empty">
      <button class="button primary" @click="create">
        <AppIcon name="plus" />{{ store.recipients.length ? t.inbox.newChat : t.inbox.newAgent }}
      </button>
    </div>
    <div v-else class="inbox-body">
      <InboxThreadList
        :filter="filter"
        :search="state.search"
        :lists="lists"
        :class="{ 'narrow-hidden': state.conversation && !!selection }"
        :rows="visible"
        :profiles="store.recipients"
        :selected-id="selection?.key"
        :diagnostics="diagnostics"
        @select="select"
        @update:filter="changeFilter"
        @update:search="changeFilter(filter, $event)"
      />
      <InboxConversation
        v-if="selection"
        ref="conversation"
        @reply="reply"
        :class="{ 'narrow-hidden': !state.conversation }"
        :row="selection"
        :profiles="store.recipients"
        :details-open="state.details"
        @back="back"
        @details="details"
      >
        <template #menu="{ thread }">
          <button
            v-if="thread.lifecycle === 'open'"
            class="button quiet pin"
            :aria-pressed="memory.pinned.has(thread.id)"
            @click="memory.update({ kind: 'pin', id: thread.id, pinned: !memory.pinned.has(thread.id) })"
          >
            {{ memory.pinned.has(thread.id) ? t.inbox.view.unpin : t.inbox.view.pin }}
          </button>
          <InboxChatActions :key="thread.id" :thread="thread"
        /></template>
        <template #message-actions="{ message }"><InboxMessageDeliveries :message="message" /></template>
        <template #timeline-end="{ thread }"><InboxLiveDelivery :thread="thread" /></template>
        <template #footer="{ thread }">
          <InboxChatActions v-if="thread.lifecycle === 'archived'" :key="thread.id" :thread="thread" footer />
          <InboxComposer
            v-else
            ref="composer"
            @jump="conversation?.focusMessage($event)"
            :key="thread.id"
            :thread="thread"
          />
        </template>
      </InboxConversation>
      <div v-else class="conversation empty narrow-hidden">{{ t.inbox.noSelection }}</div>
      <InboxThreadDetails v-if="detailRow" :row="detailRow" :profiles="store.recipients" @close="details">
        <template #default="{ thread }"><InboxDeliveryLimits :thread="thread" /></template>
      </InboxThreadDetails>
    </div>

    <InboxNewChat
      v-if="newChat"
      :assignment="state.tab === 'jobs'"
      :recipient="recipient"
      @close="clearChat"
      @created="
        (id) => {
          clearChat()
          created(id)
        }
      "
    />
    <InboxProfileDialogs
      v-if="profileDialog"
      :initial="profileDialog"
      :edit-id="editId"
      :grant="grant"
      @close="
        profileDialog = undefined;
        grant = undefined;
        editId = undefined
      "
    />
  </div>
</template>

<style scoped>
.problem {
  color: var(--red);
  padding-inline: var(--page-inline);
}
.pin {
  font-size: var(--text-s);
  padding: 4px 8px;
  min-height: 28px;
}
.inbox {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  container: inbox / inline-size;
}

.inbox-body {
  position: relative;
  display: grid;
  grid-template-columns: var(--list-width) minmax(0, 1fr) auto;
  flex: 1;
  min-height: 0;
}

.empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  padding: 24px;
  color: var(--muted);
}

@container inbox (max-width: 799px) {
  .inbox-body {
    grid-template-columns: minmax(0, 1fr);
  }

  .narrow-hidden {
    display: none;
  }
}
</style>
