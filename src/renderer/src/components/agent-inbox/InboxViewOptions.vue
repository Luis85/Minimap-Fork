<script setup lang="ts">
import { ref } from 'vue'
import { inboxFilters, type InboxFilter } from '../../../../shared/agent-inbox/view-memory'
import { useInboxViewStore } from '../../stores/inbox-view'
import { useInboxStore } from '../../stores/inbox'
import { isIncoming } from '../../agent-inbox/threads'
import { useMessages } from '../../composables/use-i18n'
import ModalDialog from '../ui/ModalDialog.vue'
import AppIcon from '../ui/AppIcon.vue'
import InboxPreferences from './InboxPreferences.vue'
defineProps<{ filter: InboxFilter; counts: Record<InboxFilter, number> }>()
const emit = defineEmits<{ close: []; choose: [filter: InboxFilter]; search: [query: string] }>()
const quick = {
  reviewer: 'from:reviewer',
  unread: 'is:unread',
  decision: 'type:decision',
  failed: 'status:failed',
  artifact: 'has:artifact'
}
function choose(event: Event) {
  if (!(event.target instanceof HTMLSelectElement) || !event.target.value) return
  emit('search', event.target.value)
  emit('close')
}
const confirmation = ref(false)
const t = useMessages()
const memory = useInboxViewStore()
const inbox = useInboxStore()
function markAll() {
  const unread = inbox.rows.flatMap((row) =>
    row.thread.messages.filter((m) => isIncoming(m) && !memory.seen.has(m.id)).map((m) => m.id)
  )
  memory.mark(unread, true)
  emit('close')
}
</script>
<template>
  <ModalDialog
    class="modal-dialog inbox-options-dialog"
    aria-labelledby="inbox-options-title"
    return-focus
    @close="emit('close')"
  >
    <header class="dialog-heading">
      <h1 id="inbox-options-title">{{ confirmation ? t.inbox.view.confirmRead : t.inbox.view.view }}</h1>
      <button class="button quiet close" :aria-label="t.inbox.delivery.close" @click="emit('close')">
        <AppIcon name="close" />
      </button>
    </header>
    <div v-if="!confirmation" class="body">
      <h2>{{ t.inbox.chats }}</h2>
      <div class="choices">
        <button
          v-for="key in inboxFilters"
          :key="key"
          :data-filter="key"
          :aria-pressed="filter === key"
          @click="
            emit('choose', key);
            emit('close')
          "
        >
          <AppIcon name="check" />{{ t.inbox.filters[key] }}<span>{{ counts[key] }}</span>
        </button>
      </div>
      <label class="quick"
        >{{ t.inbox.searchTools.quick }}
        <select @change="choose">
          <option value="">{{ t.inbox.searchTools.choose }}</option>
          <option v-for="(query, id) in quick" :key="id" :value="query">
            {{ t.inbox.searchTools.quickOptions[id] }}
          </option>
        </select>
      </label>
      <InboxPreferences />
    </div>
    <footer>
      <template v-if="confirmation">
        <button class="button" @click="confirmation = false">{{ t.inbox.view.cancel }}</button>
        <button class="button primary" @click="markAll">{{ t.inbox.view.markRead }}</button>
      </template>
      <template v-else>
        <button class="button quiet left" :disabled="!counts.unread" @click="confirmation = true">
          {{ t.inbox.view.readAll }}
        </button>
        <button class="button primary view-done" @click="emit('close')">{{ t.inbox.view.done }}</button>
      </template>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.inbox-options-dialog {
  width: min(496px, calc(100vw - 24px));
  padding: 0;
  overflow: hidden;
}
.inbox-options-dialog[open] {
  display: flex;
  flex-direction: column;
}
.dialog-heading,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px 20px;
}
footer {
  justify-content: flex-end;
  flex-wrap: wrap;
  border-top: 1px solid var(--line);
}
.left {
  margin-right: auto;
}
h1,
h2 {
  font-size: var(--text-l);
  margin: 0;
}
h2 {
  font-size: var(--text-base);
  margin-bottom: 12px;
}
.body {
  background: var(--base);
  border-top: 1px solid var(--line);
  padding: 16px;
  overflow: auto;
}
.choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}
.choices button {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  border: 0;
  padding: 6px;
  color: var(--text);
  background: none;
  font: inherit;
  font-size: var(--text-m);
  cursor: pointer;
  border-radius: var(--radius-m);
}
.choices button:hover {
  background: var(--hover);
}
.choices button[aria-pressed='true'] {
  background: var(--selected);
  font-weight: 600;
}
.choices button[aria-pressed='false'] :deep(svg) {
  visibility: hidden;
}
.choices button span {
  margin-left: auto;
  color: var(--muted);
}
.quick {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}
.quick select {
  max-width: 100%;
  padding: 8px;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  font: inherit;
}
</style>
