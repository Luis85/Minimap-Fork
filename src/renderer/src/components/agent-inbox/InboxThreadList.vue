<script setup lang="ts">
import { usePageFilter } from '../../composables/use-page-filter'
import { computed, useTemplateRef } from 'vue'
import { commandKeys } from '../../../../shared/commands'
import { ariaKeys, keyLabel } from '../../../../shared/command-keys'
import { api } from '../../app/api'
import { useKeys } from '../../composables/use-keys'
import { useViewStore } from '../../stores/view'
import type { AgentProfile, InboxDiagnostic } from '../../../../shared/agent-inbox/model'
import { chatDeliveryStatus } from '../../agent-inbox/delivery-state'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import InboxThreadFacts from './InboxThreadFacts.vue'
import { inboxFilters, nameOf, type InboxFilter, type InboxRow } from '../../agent-inbox/threads'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { useInboxReferences } from '../../composables/use-inbox-references'

const props = defineProps<{
  rows: InboxRow[]
  profiles: AgentProfile[]
  counts: Record<InboxFilter, number>
  selectedId: string | undefined
  diagnostics: InboxDiagnostic[]
}>()

const filter = defineModel<InboxFilter>('filter', { required: true })
const search = defineModel<string>('search', { required: true })
const emit = defineEmits<{ select: [row: InboxRow] }>()
const t = useMessages()
const delivery = useInboxDelivery()
const references = useInboxReferences()
const mainView = useViewStore()
const searchField = useTemplateRef('searchField')
const searchKeys = commandKeys(api.host.id, 'inbox-search')
const searchKey = keyLabel(searchKeys)

/* Strg+F setzt den Fokus in die Suche, solange die Inbox vorn liegt (suche/07, Q13). */
useKeys({
  'inbox-search': () => {
    if (mainView.page !== 'inbox' || !searchField.value) return false
    searchField.value.focus()
    searchField.value.select()
  }
})

function time(timestamp: string): string {
  const date = new Date(timestamp)
  const options: Intl.DateTimeFormatOptions =
    date.toDateString() === new Date().toDateString() ? { timeStyle: 'short' } : { dateStyle: 'short' }
  return new Intl.DateTimeFormat(currentLocale(), options).format(date)
}

function state({ invalid, questions, thread }: InboxRow): 'invalid' | 'archived' | 'needs' | undefined {
  if (invalid) return 'invalid'
  if (thread.lifecycle === 'archived') return 'archived'
  return questions > 0 ? 'needs' : undefined
}

function snippet(row: InboxRow) {
  if (!row.latest) return undefined
  return {
    sender: nameOf(row.latest.from, props.profiles, t.value.inbox.owner),
    body: row.latest.body.slice(0, 256).replace(/\s+/g, ' ').trim()
  }
}

const items = computed(() =>
  props.rows.map((row) => {
    const local = state(row)
    const status = chatDeliveryStatus(delivery.byThread.get(row.thread.id) ?? [])
    const link = row.thread.references[0]
    const timestamp = row.latest?.createdAt ?? row.thread.createdAt
    return {
      row,
      selected: row.thread.id === props.selectedId ? ('true' as const) : undefined,
      timestamp,
      time: time(timestamp),
      snippet: snippet(row),
      facts: { local, status, unread: row.unread, reference: link && references.label(link) },
      hasFacts: Boolean(local || status || row.unread || link)
    }
  })
)
const empty = computed(() => !props.rows.length && !props.diagnostics.length)
const emptyLabel = computed(() => (search.value ? t.value.inbox.noMatches : t.value.inbox.noChats))

// Solange das Feld zu sehen ist, nimmt es Strg+F (suche/07, Q13).
usePageFilter('inbox')
</script>

<template>
  <div class="chat-pane">
    <div class="filters">
      <div class="filter-options" role="group" :aria-label="t.inbox.filterLabel">
        <button
          v-for="name in inboxFilters"
          :key="name"
          type="button"
          :aria-pressed="filter === name"
          @click="filter = name"
        >
          {{ t.inbox.filters[name] }}
          <span class="count" :class="{ needs: name === 'needs' && counts[name] }">{{ counts[name] }}</span>
        </button>
      </div>
      <span class="search-field">
        <input
          ref="searchField"
          v-model="search"
          class="search"
          type="search"
          :placeholder="t.inbox.search"
          :aria-label="t.inbox.search"
          :aria-keyshortcuts="ariaKeys(searchKeys)"
        />
        <kbd v-if="!search" class="key-hint" aria-hidden="true">{{ searchKey }}</kbd>
      </span>
    </div>
    <ul class="chat-list" :aria-label="t.inbox.chats">
      <li v-for="item in items" :key="item.row.thread.id">
        <button
          class="chat-item"
          :class="{ unread: item.row.unread }"
          type="button"
          :aria-current="item.selected"
          @click="emit('select', item.row)"
        >
          <span class="title truncate">{{ item.row.thread.title }}</span>
          <time :datetime="item.timestamp">{{ item.time }}</time>
          <span v-if="item.snippet" class="snippet truncate">
            <b>{{ item.snippet.sender }}:</b> {{ item.snippet.body }}
          </span>
          <InboxThreadFacts v-if="item.hasFacts" class="facts" v-bind="item.facts" />
        </button>
      </li>
      <li
        v-for="diagnostic in diagnostics"
        :key="diagnostic.entry + diagnostic.reason"
        class="diagnostic inline-content"
      >
        <InboxThreadFacts local="invalid" :reference="diagnostic.entry" :reference-title="diagnostic.entry" />
      </li>
      <li v-if="empty" class="list-empty">{{ emptyLabel }}</li>
    </ul>
  </div>
</template>

<style scoped>
.chat-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-right: 1px solid var(--line);
}

.filters {
  display: grid;
  gap: 8px;
  padding: 12px 12px 8px;
}

.filter-options {
  display: flex;
  flex-wrap: wrap;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  overflow: clip;
}

.filter-options button {
  flex: auto;
  min-height: 28px;
  padding: 3px 6px;
  border: 0;
  color: var(--muted);
  background: transparent;
  white-space: nowrap;
  font: inherit;
  font-size: var(--text-s);
  cursor: pointer;
}

.filter-options button:hover {
  background: var(--hover);
}

.filter-options button[aria-pressed='true'] {
  color: var(--text);
  background: var(--selected);
  font-weight: 600;
}

.filter-options button:focus-visible {
  outline-offset: -2px;
}

.count {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.count.needs {
  color: var(--amber);
  font-weight: 600;
}

.search-field {
  position: relative;
  display: flex;
  min-width: 0;
}

.search {
  min-width: 0;
  width: 100%;
  min-height: 34px;
  padding: 6px 64px 6px 8px;
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  color: var(--text);
  background: var(--inset);
  font: inherit;
}

.search::placeholder {
  color: var(--muted);
}

/* Aussehen der Taste: `.key-hint` in styles/components.css; wie im Feature Backlog (FeatureFilters.vue). */
.search-field kbd {
  position: absolute;
  top: 50%;
  right: 8px;
  white-space: nowrap;
  transform: translateY(-50%);
  pointer-events: none;
}

.search:focus + kbd {
  display: none;
}

.chat-list {
  flex: 1;
  min-height: 0;
  display: grid;
  align-content: start;
  gap: 4px;
  margin: 0;
  padding: 0 8px 12px;
  overflow: auto;
  list-style: none;
}

.chat-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 3px 8px;
  width: 100%;
  min-width: 0;
  padding: 10px 10px 11px;
  border: 0;
  border-radius: var(--radius-m);
  color: var(--text);
  background: transparent;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.chat-item:hover {
  background: var(--hover);
}

.chat-item[aria-current='true'] {
  background: var(--selected);
}

.title {
  font-size: var(--text-m);
  font-weight: 600;
}

.unread .title {
  font-weight: 700;
}

time,
.snippet,
.facts,
.list-empty,
.diagnostic {
  font-size: var(--text-s);
}

time {
  color: var(--hidden);
  font-variant-numeric: tabular-nums;
}

.snippet,
.facts {
  grid-column: 1 / -1;
}

.snippet,
.list-empty {
  color: var(--muted);
}

.list-empty,
.diagnostic {
  padding: 8px 10px;
}

.snippet b {
  color: var(--text);
  font-weight: 600;
}

@container inbox (max-width: 760px) {
  .chat-pane {
    border-right: 0;
  }
}
</style>
