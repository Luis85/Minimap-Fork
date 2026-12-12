<script setup lang="ts">
import { useInboxDraftStore } from '../../stores/inbox-drafts'
import { queryTerms } from '../../../../shared/agent-inbox/inbox-search'
import { useInboxSearch } from '../../stores/inbox-deferrals'
import { computed, ref, onMounted, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import type { AgentProfile, InboxDiagnostic } from '../../../../shared/agent-inbox/model'
import { chatDeliveryStatus } from '../../agent-inbox/delivery-state'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import InboxThreadFacts from './InboxThreadFacts.vue'
import { useInboxViewStore } from '../../stores/inbox-view'
import { inboxFilters } from '../../../../shared/agent-inbox/view-memory'
import type { ListRow } from '../../agent-inbox/lists'
import InboxViewOptions from './InboxViewOptions.vue'
import AppIcon from '../ui/AppIcon.vue'
import { nameOf, type InboxFilter, type InboxRow } from '../../agent-inbox/threads'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { useInboxReferences } from '../../composables/use-inbox-references'

const props = defineProps<{
  rows: ListRow[]
  profiles: AgentProfile[]
  lists: Record<InboxFilter, ListRow[]>
  selectedId: string | undefined
  diagnostics: InboxDiagnostic[]
}>()

const filter = defineModel<InboxFilter>('filter', { required: true })
const search = defineModel<string>('search', { required: true })
const emit = defineEmits<{ select: [row: ListRow] }>()
const t = useMessages()
const options = ref(false)
const memory = useInboxViewStore()
const drafts = useInboxDraftStore()
const lookup = useInboxSearch()
const terms = computed(() => queryTerms(search.value))
function remove(index: number) {
  search.value = terms.value
    .filter((_, i) => i !== index)
    .map((term) => term.raw)
    .join(' ')
}
function highlight(text?: string) {
  if (!text) return
  const lower = text.toLowerCase()
  const term = terms.value.find((t) => lower.includes(t.value))
  if (!term) return { before: text, match: '', after: '' }
  const start = lower.indexOf(term.value)
  const end = start + term.value.length
  return { before: text.slice(0, start), match: text.slice(start, end), after: text.slice(end) }
}
const list = useTemplateRef('list')
const basic = inboxFilters.slice(0, 3)
const counts = computed(() => ({
  needs: props.lists.needs.length,
  all: props.lists.all.length,
  unread: props.lists.unread.length,
  running: props.lists.running.length,
  failed: props.lists.failed.length,
  later: props.lists.later.length,
  halted: props.lists.halted.length,
  archive: props.lists.archive.length
}))

let timer: ReturnType<typeof setTimeout> | undefined
function saveTop() {
  clearTimeout(timer)
  const top = list.value?.scrollTop
  if (top !== undefined && top >= 0 && top !== memory.preferences.listTop) memory.configure({ listTop: top })
}
function scroll() {
  clearTimeout(timer)
  timer = setTimeout(saveTop, 250)
}
function reveal() {
  list.value?.querySelector('[aria-current=true]')?.scrollIntoView?.({ block: 'nearest' })
}
onMounted(() => {
  if (list.value) list.value.scrollTop = memory.preferences.listTop
  if (!memory.preferences.listTop) reveal()
})
onBeforeUnmount(saveTop)
watch(() => props.selectedId, reveal, { flush: 'post' })
const delivery = useInboxDelivery()
const references = useInboxReferences()

function time(timestamp: string): string {
  const date = new Date(timestamp)
  const options: Intl.DateTimeFormatOptions =
    date.toDateString() === new Date().toDateString() ? { timeStyle: 'short' } : { dateStyle: 'short' }
  return new Intl.DateTimeFormat(currentLocale(), options).format(date)
}

function state({ invalid, questions, thread, attention }: InboxRow): 'invalid' | 'archived' | 'needs' | undefined {
  if (invalid) return 'invalid'
  if (thread.lifecycle === 'archived') return 'archived'
  return (attention ?? questions) > 0 ? 'needs' : undefined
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
    const local = row.action?.id.startsWith('delivery:') ? undefined : state(row)
    const records = delivery.byThread.get(row.thread.id) ?? []
    const status = records.find((d) => 'delivery:' + d.id === row.action?.id)?.status ?? chatDeliveryStatus(records)
    const link = row.thread.references[0]
    const timestamp = row.latest?.createdAt ?? row.thread.createdAt
    return {
      row,
      selected: row.key === props.selectedId ? ('true' as const) : undefined,
      timestamp,
      time: time(timestamp),
      excerpt: highlight(row.excerpt),
      snippet: snippet(row),
      facts: { local, status, unread: row.unread, reference: link && references.label(link) },
      hasFacts: Boolean(local || status || row.unread || link)
    }
  })
)
const empty = computed(() => !props.rows.length && !props.diagnostics.length)
const emptyLabel = computed(() =>
  search.value ? t.value.inbox.noMatches : filter.value === 'needs' ? t.value.inbox.view.allDone : t.value.inbox.noChats
)
</script>

<template>
  <div class="chat-pane">
    <div class="filters">
      <div class="filter-options" role="group" :aria-label="t.inbox.filterLabel">
        <button v-for="name in basic" :key="name" type="button" :aria-pressed="filter === name" @click="filter = name">
          {{ t.inbox.filters[name] }}
          <span class="count" :class="{ needs: name === 'needs' && counts[name] }">{{ counts[name] }}</span>
        </button>
        <button class="view-options" :aria-label="t.inbox.view.label" aria-haspopup="dialog" @click="options = true">
          <AppIcon name="more" />
        </button>
      </div>
      <InboxViewOptions
        v-if="options"
        :filter="filter"
        :counts="counts"
        @close="options = false"
        @choose="filter = $event"
        @search="search = $event"
      />
      <input
        maxlength="1000"
        v-model="search"
        class="search"
        type="search"
        :placeholder="t.inbox.search"
        :aria-label="t.inbox.search"
      />
      <div v-if="terms.some((term) => term.key)" class="chips">
        <template v-for="(term, index) in terms" :key="index">
          <button
            v-if="term.key"
            class="button quiet"
            :aria-label="t.inbox.searchTools.remove(term.raw)"
            @click="remove(index)"
          >
            {{ term.raw }}<AppIcon name="close" />
          </button>
        </template>
      </div>
      <button v-if="!basic.includes(filter)" class="button quiet extra" @click="filter = 'all'">
        {{ t.inbox.filters[filter] }} <AppIcon name="close" />
      </button>
    </div>
    <ul ref="list" @scroll="scroll" class="chat-list" :aria-label="t.inbox.chats">
      <li v-for="item in items" :key="item.row.key">
        <h2 v-if="item.row.group && !search.trim()" class="group-label">{{ t.inbox.view.groups[item.row.group] }}</h2>
        <button
          class="chat-item"
          :data-row="item.row.key"
          :class="{ unread: item.row.unread }"
          type="button"
          :aria-current="item.selected"
          @click="emit('select', item.row)"
        >
          <span class="title truncate"
            ><span v-if="item.row.action?.priority" class="priority"
              >{{ t.inbox.questions.priority[item.row.action.priority] }} ·
            </span>
            <span v-if="memory.preferences.muted?.includes(item.row.thread.id)" class="draft"
              >{{ t.inbox.questions.muted }} · </span
            ><span v-if="drafts.values.get(item.row.thread.id)?.body" class="draft"
              >{{ t.inbox.chatWrites.draft }} · </span
            >{{ item.row.thread.title }}</span
          >
          <time :datetime="item.timestamp">{{ item.time }}</time>
          <span v-if="item.excerpt" class="snippet truncate"
            >{{ item.excerpt.before }}<mark v-if="item.excerpt.match">{{ item.excerpt.match }}</mark
            >{{ item.excerpt.after }}</span
          >
          <span v-else-if="item.snippet && !memory.preferences.compact" class="snippet truncate">
            <b>{{ item.snippet.sender }}:</b> {{ item.snippet.body }}
          </span>
          <span v-if="item.row.deferred" class="facts">{{ t.inbox.filters.later }}</span>
          <InboxThreadFacts v-else-if="item.hasFacts" class="facts" v-bind="item.facts" />
        </button>
      </li>
      <li
        v-for="diagnostic in diagnostics"
        :key="diagnostic.entry + diagnostic.reason"
        class="diagnostic inline-content"
      >
        <InboxThreadFacts local="invalid" :reference="diagnostic.entry" :reference-title="diagnostic.entry" />
      </li>
      <li v-if="empty" class="list-empty">
        {{ lookup.failed ? t.inbox.searchTools.failed : lookup.pending ? t.inbox.searchTools.searching : emptyLabel }}
      </li>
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

.search {
  min-width: 0;
  width: 100%;
  min-height: 34px;
  padding: 6px 8px;
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  color: var(--text);
  background: var(--inset);
  font: inherit;
}

.search::placeholder {
  color: var(--muted);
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
  color: var(--muted);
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

@container inbox (max-width: 799px) {
  .chat-pane {
    border-right: 0;
  }
}
.group-label {
  font-size: var(--text-s);
  font-weight: 600;
  color: var(--muted);
  margin: 14px 10px 7px;
}
.filter-options .view-options {
  display: grid;
  place-items: center;
  flex: 0 0 32px;
}
.extra {
  justify-self: start;
}
.chat-pane {
  container-type: inline-size;
}
@container (max-width:305px) {
  .filter-options button {
    padding-inline: 3px;
  }
  .filter-options .count {
    display: block;
  }
}
mark {
  background: var(--selected);
  color: var(--text);
  font-weight: 600;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}
.chips button {
  font-size: var(--text-s);
  min-height: 26px;
  padding: 4px 6px;
  border-color: var(--line);
  white-space: normal;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.priority {
  color: var(--amber);
}
.draft {
  color: var(--muted);
  font-weight: 400;
}
</style>
