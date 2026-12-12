<script setup lang="ts">
import { ref, computed } from 'vue'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import { useInboxStore } from '../../stores/inbox'
import { useInboxViewStore } from '../../stores/inbox-view'
import { useMessages } from '../../composables/use-i18n'
import { nameOf } from '../../agent-inbox/threads'
import InboxDataTable from './InboxDataTable.vue'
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
    <InboxDataTable>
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
    </InboxDataTable>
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
@container inbox (max-width:560px) {
  .jobs {
    padding: 12px;
  }
}
</style>
