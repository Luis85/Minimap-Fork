<script setup lang="ts">
import { computed, ref } from 'vue'
import { queryTerms } from '../../../../shared/agent-inbox/inbox-search'
import { inboxFilters, type InboxFilter } from '../../../../shared/agent-inbox/view-memory'
import { useInboxViewStore } from '../../stores/inbox-view'
import { useMessages } from '../../composables/use-i18n'
import type { ListRow } from '../../agent-inbox/lists'
import InboxViewOptions from './InboxViewOptions.vue'
import AppIcon from '../ui/AppIcon.vue'
const props = defineProps<{ lists: Record<InboxFilter, ListRow[]> }>()
const filter = defineModel<InboxFilter>('filter', { required: true })
const search = defineModel<string>('search', { required: true })
const memory = useInboxViewStore()
const t = useMessages()
const options = ref(false)
const terms = computed(() => queryTerms(search.value))
function remove(index: number) {
  search.value = terms.value
    .filter((_, i) => i !== index)
    .map((term) => term.raw)
    .join(' ')
}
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
</script>
<template>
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
    <button
      v-if="memory.preferences.label"
      class="button quiet extra"
      @click="memory.configure({ label: undefined, selected: null, action: null })"
    >
      {{ memory.preferences.label }} <AppIcon name="close" />
    </button>
    <button v-if="!basic.includes(filter)" class="button quiet extra" @click="filter = 'all'">
      {{ t.inbox.filters[filter] }} <AppIcon name="close" />
    </button>
  </div>
</template>
<style scoped>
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

.filter-options .view-options {
  display: grid;
  place-items: center;
  flex: 0 0 32px;
}
.extra {
  justify-self: start;
}

@container (max-width:305px) {
  .filter-options button {
    padding-inline: 3px;
  }
  .filter-options .count {
    display: block;
  }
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
</style>
