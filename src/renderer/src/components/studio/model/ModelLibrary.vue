<script setup lang="ts">
import { computed, ref } from 'vue'
import BuiltInIndex from './BuiltInIndex.vue'
import { useProductMessages } from '../../../composables/use-product-messages'
import { library, visibleEntries, type EntryKind, type ModelEntry } from '../../../studio/model-library'
import type { ProductModel } from '../../../../../shared/studio/product-model'

const props = defineProps<{ model: ProductModel; revision: number; environment?: string | undefined }>()
const emit = defineEmits<{ open: [entry: ModelEntry] }>()
const t = useProductMessages()
const filter = ref<EntryKind | 'all'>('all')
const query = ref('')
const technical = ref(false)
const rows = computed(() => library(props.model, t.value))
const matches = computed(() => visibleEntries(rows.value, filter.value, query.value))
const selected = ref('studio:assignTarget')
const previous = ref<string[]>([])
const current = computed(() => rows.value.find((item) => item.id === selected.value) ?? matches.value[0])
const related = computed(() => {
  const entry = current.value
  if (!entry || entry.status === 'denied') return []
  return rows.value.filter((r) => entry.links.includes(r.id) || r.links.includes(entry.id))
})
function choose(id: string) {
  if (id === selected.value) return
  previous.value = [...previous.value.slice(-30), selected.value]
  selected.value = id
}
function back() {
  const id = previous.value.pop()
  if (id) selected.value = id
}
const kinds = ['all', 'object', 'property', 'action', 'test'] as const
const labels = { objects: 'showObject', rules: 'showRule', workflows: 'showWorkflow' } as const
</script>
<template>
  <div class="library">
    <aside>
      <div class="filters">
        <input v-model="query" type="search" :placeholder="t.search" :aria-label="t.search" />
        <select v-model="filter" :aria-label="t.filter">
          <option v-for="k in kinds" :key="k" :value="k">{{ t[k] }}</option>
        </select>
      </div>
      <p v-if="!matches.length" role="status">{{ t.nothing }}</p>
      <button
        v-for="r in matches"
        :key="r.id"
        class="entry"
        type="button"
        :aria-current="r.id === current?.id"
        @click="choose(r.id)"
      >
        <strong>{{ r.status === 'denied' ? t.denied : r.title }}</strong>
        <small>{{ t[r.kind] }} · {{ r.status ? t[r.status] : r.own ? t.own : t.builtin }}</small>
      </button>
    </aside>
    <article v-if="current" :data-entry="current.id">
      <div class="detail-tools">
        <button v-if="previous.length" type="button" class="button" @click="back">← {{ t.back }}</button>
        <label><input v-model="technical" type="checkbox" /> {{ t.technical }}</label>
      </div>
      <template v-if="current.status !== 'denied'">
        <small>{{ t[current.kind] }} · {{ environment ? (current.own ? t.own : t.builtin) : t.example }}</small>
        <h3>{{ current.title }}</h3>
        <p>{{ current.text }}</p>
        <p v-if="current.status" role="status">{{ t[current.status] }}</p>
        <dl>
          <template v-if="technical"
            ><dt>{{ t.itemCode }}</dt>
            <dd><code>{{ current.id }}</code></dd></template
          >
          <dt>{{ t.version }}</dt>
          <dd>{{ current.version ?? (current.own ? revision : 1) }}</dd>
          <template v-if="current.id.endsWith(':assignTarget')">
            <dt>{{ t.input }}</dt>
            <dd>{{ t.targets }}</dd>
            <dt>{{ t.output }}</dt>
            <dd>{{ t.result }}</dd>
            <dt>{{ t.event }}</dt>
            <dd>{{ t.trigger }}</dd>
            <dt>{{ t.effect }}</dt>
            <dd>{{ t.impact }}</dd>
          </template>
        </dl>
        <button
          v-if="current.page && !current.status"
          type="button"
          class="button primary"
          @click="emit('open', current)"
        >
          {{ t[labels[current.page]] }}
        </button>
        <section v-if="environment && (current.id === 'studio:marker' || current.id === 'studio:workflow')">
          <h4>{{ t.entries }}</h4>
          <BuiltInIndex :key="current.id" :environment="environment" :type="current.id" />
        </section>
        <section v-if="related.length">
          <h4>{{ t.related }}</h4>
          <button v-for="entry in related" :key="entry.id" type="button" class="link" @click="choose(entry.id)">
            {{ entry.status === 'denied' ? t.denied : entry.title }}<small>{{ t[entry.kind] }} →</small>
          </button>
        </section>
      </template>
      <p v-else>{{ t.lockedInfo }}</p>
    </article>
  </div>
</template>
<style scoped>
.library {
  display: grid;
  grid-template-columns: minmax(220px, 32%) minmax(0, 1fr);
  gap: clamp(16px, 4cqi, 54px);
  align-items: start;
}
.filters {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.filters input {
  flex: 1;
  min-width: 120px;
}
.entry,
.link {
  display: flex;
  width: 100%;
  gap: 4px;
  text-align: start;
  padding: 12px;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  color: inherit;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.entry {
  flex-direction: column;
  border-radius: var(--radius-m);
}
.link {
  justify-content: space-between;
  align-items: center;
  padding-inline: 0;
}
.entry:hover,
.link:hover,
.entry[aria-current='true'] {
  background: var(--inset);
}
.entry[aria-current='true'] {
  box-shadow: inset 3px 0 var(--accent);
}
article {
  overflow-wrap: anywhere;
  max-width: 680px;
}
.detail-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}
label,
small,
dt {
  font-size: var(--text-s);
  color: var(--muted);
}
h3 {
  font-size: 1.55em;
  line-height: 1.25;
  margin: 6px 0;
}
p,
dd {
  line-height: 1.55;
}
dl {
  display: grid;
  grid-template-columns: minmax(85px, 23%) 1fr;
  gap: 10px 14px;
  margin: 20px 0;
}
dd {
  margin: 0;
}
h4 {
  margin: 28px 0 6px;
}
@container (width < 620px) {
  .library {
    grid-template-columns: 1fr;
  }
  aside {
    max-height: 240px;
    overflow: auto;
  }
}
</style>
