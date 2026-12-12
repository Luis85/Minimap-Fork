<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import type { HistoryMessage, HistoryPage, HistoryQuery } from '../../../../shared/sessions/provider-history'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { groupHistory } from '../../sessions/reading'
import ReadingRow from './ReadingRow.vue'

const props = defineProps<{ sessionId: SessionId }>()
const emit = defineEmits<{ close: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeChat.discovery)
const back = useTemplateRef<HTMLButtonElement>('back')
const archived = ref(false)
const busy = ref(false)
const failed = ref(false)
const list = shallowRef<Extract<HistoryPage, { kind: 'list' }>>()
const history = shallowRef<Extract<HistoryPage, { kind: 'history' }>>()
const next = computed(() => (history.value ? history.value.next : list.value?.next))
const plain = new Map<string, string | null>()

function row(item: HistoryMessage) {
  if (item.kind === 'user' || item.kind === 'assistant')
    return groupHistory([{ kind: 'message', role: item.kind, text: item.text }])[0]
  if (item.kind === 'tool') return groupHistory([{ kind: 'tool', name: t.value.tool, subagent: false }])[0]
  return undefined
}
const rows = computed(() =>
  history.value?.items.map((item) => ({
    reading: row(item),
    notice: item.kind === 'approval' || item.kind === 'failure' ? t.value[item.kind] : t.value.other
  }))
)
async function load(query: HistoryQuery) {
  if (busy.value) return
  busy.value = true
  failed.value = false
  try {
    const result = await api.native.discover({ sessionId: props.sessionId, query })
    if ('reason' in result) {
      failed.value = true
      return
    }
    const page = result.value
    if (page.kind === 'history') {
      history.value = { ...page, items: [...(history.value?.items ?? []), ...page.items] }
    } else {
      const previous = query.kind === 'list' ? [] : (list.value?.items ?? [])
      list.value = { ...page, items: [...previous, ...page.items] }
      if (query.kind === 'list') archived.value = query.archived
    }
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}
function leave() {
  if (history.value) {
    history.value = undefined
    failed.value = false
  } else emit('close')
}
onMounted(() => {
  back.value?.focus()
  void load({ kind: 'list', archived: false })
})
</script>
<template>
  <aside class="review" :aria-label="t.title" @keydown.esc.stop="leave">
    <div class="bar">
      <button ref="back" class="button" type="button" @click="leave">{{ messages.nativeChat.review.back }}</button>
      <strong>{{ t.title }}</strong>
    </div>
    <p>{{ t.detail }}</p>
    <div v-if="!history" class="bar">
      <button
        v-for="choice in [false, true]"
        :key="String(choice)"
        class="button"
        type="button"
        :aria-pressed="choice === archived"
        :disabled="busy"
        @click="load({ kind: 'list', archived: choice })"
      >
        {{ choice ? t.archive : t.active }}
      </button>
    </div>
    <div v-if="history">
      <template v-for="(record, index) in rows" :key="index">
        <ReadingRow v-if="record.reading" :row="record.reading" :rendered="plain" :assistant="t.assistant" />
        <p v-else>{{ record.notice }}</p>
      </template>
    </div>
    <template v-else>
      <button
        v-for="entry in list?.items"
        :key="entry.key"
        type="button"
        class="button entry"
        :disabled="busy"
        @click="load({ kind: 'page', key: entry.key })"
      >
        {{ entry.title || t.fallback }}
      </button>
    </template>
    <p v-if="busy" role="status">{{ messages.nativeChat.loading }}</p>
    <p v-else-if="failed" role="alert">{{ t.unavailable }}</p>
    <p v-else-if="!next && !(history ?? list)?.items.length">{{ t.empty }}</p>
    <button v-if="next" type="button" class="button" :disabled="busy" @click="load({ kind: 'page', key: next })">
      {{ t.more }}
    </button>
  </aside>
</template>
<style scoped>
.review {
  --reading-gutter: 6rem;
  min-width: 0;
  min-height: 0;
  padding: 12px;
  overflow: auto;
  border-left: 1px solid var(--line);
  background: var(--surface);
  font-size: var(--text-m);
  user-select: text;
}
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
p {
  color: var(--muted);
  line-height: 1.5;
}
.button[aria-pressed='true'] {
  background: var(--selected);
  color: var(--accent);
}
.entry {
  display: block;
  width: 100%;
  text-align: left;
  margin-bottom: 6px;
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
