<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { filteredEntries, libraryTemplates, type LibraryFilter, type Entry } from '../../workflows/library'
import { workflowPreview } from '../../../../shared/workflows/preview'
import { useSettingsStore } from '../../stores/settings'
import WorkflowPreview from './WorkflowPreview.vue'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ items: Entry[] }>()
defineEmits<{ open: [file: string]; menu: [file: string]; create: [id: string]; refresh: [] }>()
const t = useMessages()
const l = computed(() => t.value.workflows.library)
const settings = useSettingsStore()
const layout = computed(() => settings.values.workflowLibraryLayout)
const query = ref('')
const filter = ref<LibraryFilter>('active')
const templates = ref(false)
const limit = ref(36)
const examples = computed(() =>
  libraryTemplates(l.value).map((d) => ({
    file: d.id,
    id: d.id,
    name: d.name,
    preview: workflowPreview(d),
    archived: false,
    revision: ''
  }))
)
const rows = computed(() =>
  filteredEntries(
    templates.value ? examples.value : props.items,
    query.value,
    templates.value ? 'active' : filter.value
  )
)
watch([templates, filter, query], () => {
  limit.value = 36
})
function taskCount(entry: Entry) {
  return entry.preview.nodes.filter((n) => !['start', 'end', 'parallel', 'exclusive'].includes(n.kind)).length
}
function reset() {
  query.value = ''
  filter.value = 'active'
}
</script>
<template>
  <div class="tabs">
    <button class="button quiet" :aria-pressed="!templates" @click="templates = false">{{ l.definitions }}</button>
    <button class="button quiet" data-tab="templates" :aria-pressed="templates" @click="templates = true">
      {{ l.templates }}
    </button>
  </div>
  <div class="bar">
    <label class="search"
      ><AppIcon name="search" /><input v-model="query" type="search" :placeholder="l.search" :aria-label="l.search"
    /></label>
    <select v-if="!templates" v-model="filter" :aria-label="l.filter">
      <option value="active">{{ l.all }}</option>
      <option value="published">{{ l.published }}</option>
      <option value="draft">{{ l.drafts }}</option>
      <option value="archived">{{ l.archived }}</option>
    </select>
    <div class="segments">
      <button
        v-for="mode of ['gallery', 'list'] as const"
        :key="mode"
        class="button quiet"
        :aria-label="l[mode]"
        :title="l[mode]"
        :aria-pressed="layout === mode"
        @click="settings.set('workflowLibraryLayout', mode)"
      >
        <AppIcon :name="mode === 'gallery' ? 'cards' : 'list'" />
      </button>
    </div>
    <button class="button quiet" @click="$emit('refresh')">{{ l.refresh }}</button>
  </div>
  <div v-if="!rows.length" class="empty">
    <p>{{ items.length || templates || filter !== 'active' || query ? l.none : t.workflows.empty }}</p>
    <button v-if="query || filter !== 'active'" class="button" @click="reset">{{ l.reset }}</button>
    <button v-else-if="!templates" class="button" @click="templates = true">
      {{ l.templates }}<AppIcon name="right" />
    </button>
  </div>
  <div v-else :class="layout">
    <article v-for="entry in rows.slice(0, limit)" :key="entry.file" class="entry">
      <button
        class="entry-open"
        :title="entry.name"
        @click="templates ? $emit('create', entry.id) : $emit('open', entry.file)"
      >
        <WorkflowPreview v-if="layout === 'gallery'" :preview="entry.preview" />
        <span class="caption"
          ><strong>{{ entry.name }}</strong>
          <span class="meta">
            <span v-if="!templates"
              >{{ entry.archived ? l.archived : entry.version ? l.published : l.draft
              }}<template v-if="entry.version"> · {{ entry.version }}</template></span
            >
            <span>{{ l.tasks(taskCount(entry)) }}</span>
          </span>
        </span>
      </button>
      <button
        v-if="!templates"
        class="button quiet more"
        :aria-label="l.more + ' · ' + entry.name"
        :title="l.more"
        @click="$emit('menu', entry.file)"
      >
        <AppIcon name="more" />
      </button>
    </article>
  </div>
  <button v-if="rows.length > limit" class="button load" @click="limit += 36">{{ l.moreEntries }}</button>
</template>
<style scoped>
.tabs,
.bar,
.segments,
.search,
.meta {
  display: flex;
  align-items: center;
}
.tabs {
  gap: 4px;
  border-bottom: 1px solid var(--line);
}
.tabs .button {
  border-radius: 0;
  border-bottom: 2px solid transparent;
  padding-bottom: 10px;
}
.tabs [aria-pressed='true'] {
  border-bottom-color: var(--accent);
  color: var(--accent);
}
.bar {
  margin: 16px 0;
  gap: 8px;
  flex-wrap: wrap;
}
.search {
  position: relative;
  flex: 1;
  min-width: 12rem;
}
.search :deep(svg) {
  position: absolute;
  left: 10px;
  color: var(--muted);
}
.search input {
  padding-left: 34px;
  width: min(100%, 360px);
}
.segments {
  border-radius: var(--radius-m);
  padding: 2px;
  background: var(--inset);
  border: 1px solid var(--line);
}
.segments .button {
  min-height: 28px;
  padding: 4px 8px;
}
.segments [aria-pressed='true'] {
  color: var(--accent);
  background: var(--selected);
}
.gallery {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 252px), 1fr));
}
.entry {
  position: relative;
  min-width: 0;
}
.entry-open {
  width: 100%;
  display: block;
  padding: 0;
  text-align: left;
  color: inherit;
  cursor: pointer;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  overflow: hidden;
}
.entry-open:hover,
.entry:focus-within .entry-open {
  border-color: var(--line-accent);
}
.caption {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 13px 46px 14px 14px;
}
.caption strong {
  font-size: var(--text-l);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.meta {
  gap: 12px;
  flex-wrap: wrap;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}
.more {
  position: absolute;
  right: 6px;
  bottom: 22px;
  padding: 6px;
}
.list .entry-open {
  border-radius: 0;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
}
.list .entry-open:hover {
  background: var(--hover);
}
.list .caption {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
.list .more {
  top: 50%;
  bottom: auto;
  transform: translateY(-50%);
}
.empty {
  text-align: center;
  color: var(--muted);
  padding: 44px 12px;
}
.load {
  display: flex;
  margin: 14px auto;
}
</style>
