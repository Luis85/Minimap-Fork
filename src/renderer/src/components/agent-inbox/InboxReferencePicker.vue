<script setup lang="ts">
import { computed, ref } from 'vue'
import { useInboxPopover } from '../../composables/use-inbox-popover'
import { referenceKey, type InboxReference } from '../../agent-inbox/threads'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { useWorkflowStateStore } from '../../stores/workflow-state'

type Row = { reference: InboxReference; label: string }
const props = defineProps<{ inline?: boolean }>()
const selection = defineModel<InboxReference[]>({ required: true })
const t = useMessages()
const workflow = useWorkflowStateStore()
const query = ref('')
const { id, anchor, escape, move, opened } = useInboxPopover()
const rows = computed<Row[]>(() => [
  ...(workflow.config?.epics ?? []).map(({ id, title }): Row => ({ reference: { kind: 'epic', id }, label: title })),
  ...workflow.features.flatMap(({ id, path, title }): Row[] => [
    { reference: { kind: 'feature', path }, label: title },
    ...workflow.ticketsOf(id).map((ticket): Row => ({
      reference: { kind: 'ticket', path: ticket.path },
      label: `#${ticket.number} ${ticket.title}`
    }))
  ])
])
const matches = computed(() => {
  const lower = (value: string) => value.toLocaleLowerCase(currentLocale())
  const term = lower(query.value.trim())
  return rows.value.filter(({ label, reference }) => lower(`${label} ${referenceKey(reference)}`).includes(term))
})

function key(reference: InboxReference): string {
  return `${reference.kind}:${referenceKey(reference)}`
}

function selected(reference: InboxReference): boolean {
  return selection.value.some((entry) => key(entry) === key(reference))
}

function toggle(reference: InboxReference): void {
  selection.value = selected(reference)
    ? selection.value.filter((entry) => key(entry) !== key(reference))
    : [...selection.value, reference]
}

function chooseFirst(): void {
  const first = matches.value[0]
  if (first) toggle(first.reference)
}

function summary(): string {
  if (!props.inline) return t.value.inbox.chatWrites.reference
  return selection.value.length
    ? t.value.inbox.chatWrites.referenceCount(selection.value.length)
    : t.value.inbox.chatWrites.emptyReferences
}
</script>

<template>
  <div class="reference-picker" :class="{ inline }" @keydown.esc="escape">
    <button
      ref="trigger"
      class="button"
      :class="{ quiet: !inline }"
      type="button"
      :style="`anchor-name: ${anchor}`"
      :aria-controls="id"
      :popovertarget="id"
    >
      {{ summary() }}
    </button>
    <div
      :id="id"
      ref="panel"
      class="reference-options"
      popover="auto"
      :style="`position-anchor: ${anchor}`"
      @toggle="opened"
    >
      <input
        v-model="query"
        type="search"
        :aria-label="t.inbox.chatWrites.referenceSearch"
        :placeholder="t.inbox.chatWrites.referencePlaceholder"
        @keydown.up.prevent="move"
        @keydown.down.prevent="move"
        @keydown.enter.prevent.stop="chooseFirst"
      />
      <ul :aria-label="t.inbox.chatWrites.references" @keydown.up.prevent="move" @keydown.down.prevent="move">
        <li v-for="row in matches" :key="key(row.reference)" :class="{ ticket: row.reference.kind === 'ticket' }">
          <button type="button" :aria-pressed="selected(row.reference)" @click="toggle(row.reference)">
            <span>{{ row.label }}</span>
            <small v-if="row.reference.kind !== 'ticket'">{{ t.inbox.references[row.reference.kind] }}</small>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.reference-picker {
  position: relative;
}
.inline > button {
  display: flex;
  width: 100%;
  justify-content: space-between;
}
.reference-options {
  position: fixed;
  inset: auto;
  position-area: top;
  position-try-fallbacks: flip-block;
  position-try-order: most-height;
  margin: 6px 0;
  max-height: calc(100% - 12px);
  width: min(380px, calc(100vw - 24px));
  max-width: 100%;
  color: var(--text);
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--surface);
  padding: 8px;
  border-radius: 8px;
}
.inline .reference-options {
  width: anchor-size(width);
}
.reference-options:popover-open {
  display: flex;
  flex-direction: column;
}
.reference-options input {
  width: 100%;
}
ul {
  min-height: 0;
  height: 220px;
  overscroll-behavior: contain;
  overflow: auto;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}
li.ticket {
  padding-inline-start: 16px;
}
li button {
  display: flex;
  gap: 8px;
  justify-content: space-between;
  width: 100%;
  text-align: start;
  padding: 5px 8px;
}
li button[aria-pressed='true'] {
  background: var(--selected);
}
small {
  color: var(--muted);
}
</style>
