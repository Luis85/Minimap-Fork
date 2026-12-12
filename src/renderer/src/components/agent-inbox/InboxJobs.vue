<script setup lang="ts">
import { ref, computed } from 'vue'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import { useInboxStore } from '../../stores/inbox'
import { useInboxViewStore } from '../../stores/inbox-view'
import { useMessages } from '../../composables/use-i18n'
import { nameOf } from '../../agent-inbox/threads'
import InboxDeliveryStatus from './InboxDeliveryStatus.vue'
defineEmits<{ open: [threadId: string, messageId: string] }>()
const store = useInboxStore()
const memory = useInboxViewStore()
const delivery = useInboxDelivery()
const t = useMessages()
const query = ref('')
const status = ref('')
const order = computed(() => memory.preferences.order)
function name(id: string) {
  return nameOf(id, store.profiles, t.value.inbox.owner)
}
const rows = computed(() =>
  store.rows.flatMap(({ thread }) =>
    thread.messages.flatMap((message) => {
      if (!['assignment', 'question', 'handoff'].includes(message.kind)) return []
      return (delivery.byMessage.get(message.id) ?? []).map((row) => ({
        row,
        thread,
        message,
        from: name(message.from),
        to: name('agent:' + row.recipient)
      }))
    })
  )
)
const states = computed(() => [...new Set(rows.value.map(({ row }) => row.status))])
const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  const hits = rows.value.filter(
    (item) =>
      (!status.value || item.row.status === status.value) &&
      [item.thread.title, item.message.body, item.from, item.to].some((field) => field.toLowerCase().includes(q))
  )
  return hits.sort((a, b) =>
    order.value === 'title' ? a.thread.title.localeCompare(b.thread.title) : b.row.updatedAt - a.row.updatedAt
  )
})
</script>
<template>
  <div class="jobs">
    <div class="controls">
      <input type="search" v-model="query" :placeholder="t.inbox.search" :aria-label="t.inbox.search" />
      <select v-model="status" :aria-label="t.inbox.filterLabel">
        <option value="">{{ t.inbox.filters.all }}</option>
        <option v-for="s in states" :key="s" :value="s">{{ t.inbox.delivery.status[s] }}</option>
      </select>
    </div>
    <table>
      <thead>
        <tr>
          <th>
            <button
              :aria-label="t.inbox.view.sort"
              @click="memory.configure({ order: order === 'title' ? 'activity' : 'title' })"
            >
              {{ t.inbox.view.job }} ↕
            </button>
          </th>
          <th>{{ t.inbox.view.from }}</th>
          <th>{{ t.inbox.view.to }}</th>
          <th>{{ t.inbox.view.status }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="{ row, thread, message, from, to } in visible" :key="row.id">
          <td>
            <button @click="$emit('open', thread.id, message.id)">{{ thread.title }}</button
            ><small>{{ message.body }}</small>
          </td>
          <td>{{ from }}</td>
          <td>{{ to }}</td>
          <td><InboxDeliveryStatus :status="row.status" /></td>
        </tr>
      </tbody>
    </table>
    <p v-if="!visible.length">{{ query || status ? t.inbox.noMatches : t.inbox.view.jobsEmpty }}</p>
  </div>
</template>
<style scoped>
.jobs {
  overflow: auto;
  flex: 1;
  padding: 20px var(--page-inline);
}
.controls {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
input,
select {
  min-width: 0;
  max-width: 100%;
  font: inherit;
  padding: 8px;
  color: var(--text);
  background: var(--base);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-m);
}
td,
th {
  padding: 12px 8px;
  text-align: left;
  border-bottom: 1px solid var(--line);
  overflow-wrap: anywhere;
  max-width: 320px;
}
th,
small {
  font-size: var(--text-s);
  font-weight: 400;
  color: var(--muted);
}
small {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
button {
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
  font: inherit;
  padding: 6px 0;
  text-align: left;
}
tbody tr {
  position: relative;
}
tbody button::after {
  content: '';
  position: absolute;
  inset: 0;
}
tbody button:focus-visible {
  outline: none;
}
tbody tr:hover,
tbody tr:has(:focus-visible) {
  background: var(--hover);
}
tbody tr:has(:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
@container inbox (max-width:799px) {
  td:nth-child(2),
  th:nth-child(2) {
    display: none;
  }
}
@container inbox (max-width:560px) {
  .jobs {
    padding: 12px;
  }
  table {
    table-layout: fixed;
  }
  td:nth-child(3),
  th:nth-child(3) {
    display: none;
  }
}
</style>
