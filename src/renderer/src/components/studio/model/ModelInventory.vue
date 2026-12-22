<script setup lang="ts">
import InventoryDetails from './InventoryDetails.vue'
import ModelEvidence from './ModelEvidence.vue'
import { computed, ref, shallowRef, watch } from 'vue'
import * as v from 'valibot'
import { studioInventorySchema, type StudioInventory } from '../../../../../shared/studio/inventory'
import { useStudioModelStore } from '../../../stores/studio-model'
import { useProductMessages } from '../../../composables/use-product-messages'
import { currentLanguage } from '../../../composables/use-i18n'
import { inventoryEntries } from '../../../studio/model-inventory'

const props = defineProps<{ environment?: string | undefined }>()
const messages = useProductMessages()
const t = computed(() => messages.value.activity)
const store = useStudioModelStore()
const schema = v.pipe(v.string(), v.parseJson(), studioInventorySchema)
const snapshot = shallowRef<StudioInventory>()
const error = ref<'denied' | 'invalid'>()
const at = ref(0)
const refresh = ref(0)
const query = ref('')
const filters = ['all', 'providers', 'instances', 'watchers'] as const
const filter = ref<(typeof filters)[number]>('all')
const selected = ref<string>()
const rows = computed(() => {
  if (!snapshot.value) return []
  const text = query.value.trim().toLowerCase()
  return inventoryEntries(snapshot.value, t.value)
    .filter((row) => filter.value === 'all' || filter.value === row.group)
    .filter((row) => [row.name, row.kind, row.state, row.key].some((value) => value.toLowerCase().includes(text)))
})
const item = computed(() => rows.value.find((row) => row.key === selected.value))
const time = (stamp: number) => new Date(stamp).toLocaleString(currentLanguage())

watch([query, filter], () => {
  selected.value = undefined
})
watch(
  [() => props.environment, refresh],
  async ([environment], _, cleanup) => {
    let stale = false
    cleanup(() => {
      stale = true
    })
    snapshot.value = undefined
    selected.value = undefined
    error.value = undefined
    if (!environment) return
    const raw = await store.inventory(environment).catch(() => undefined)
    if (stale) return
    const parsed = v.safeParse(schema, raw)
    if (!parsed.success) {
      error.value = raw === '' ? 'denied' : 'invalid'
      return
    }
    at.value = Date.now()
    snapshot.value = parsed.output
  },
  { immediate: true }
)
</script>
<template>
  <section class="inventory" :aria-label="t.heading">
    <header>
      <h3>{{ t.heading }}</h3>
      <button v-if="environment" type="button" class="button" :disabled="!snapshot && !error" @click="refresh++">
        {{ t.refresh }}
      </button>
    </header>
    <p v-if="!environment">{{ t.noProject }}</p>
    <p v-else-if="error" role="alert">{{ t[error] }}</p>
    <p v-else-if="!snapshot" role="status">{{ messages.loading }}</p>
    <template v-else>
      <p>{{ t.scope }} <span role="status">{{ t.at }} · {{ time(at) }}</span></p>
      <div class="filters">
        <input v-model="query" type="search" :aria-label="t.search" :placeholder="t.search" />
        <select v-model="filter" :aria-label="messages.filter">
          <option v-for="group in filters" :key="group" :value="group">
            {{ group === 'all' ? messages.all : t[group] }}
          </option>
        </select>
      </div>
      <p v-if="!rows.length" role="status">{{ t.empty }}</p>
      <div v-else class="split">
        <div class="list">
          <button
            v-for="row in rows"
            :key="row.key"
            type="button"
            :aria-current="row.key === selected"
            @click="selected = row.key"
          >
            <span><strong>{{ row.name }}</strong><small>{{ row.kind }}</small></span>
            <span>{{ row.state }}</span>
          </button>
        </div>
        <InventoryDetails v-if="item" :item="item" :snapshot="snapshot" />
      </div>
    </template>
    <ModelEvidence v-if="environment" :environment="environment" />
  </section>
</template>
<style scoped>
header,
.filters,
.list button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.filters {
  flex-wrap: wrap;
  margin: 18px 0;
}
input {
  flex: 1 1 200px;
}
h3 {
  margin: 0;
  font-size: var(--text-l);
}
p,
small {
  color: var(--muted);
}
small {
  display: block;
  margin-top: 3px;
}
.split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(16px, 4cqi, 54px);
  overflow-wrap: anywhere;
}
.list {
  max-height: 52vh;
  overflow: auto;
}
.list button {
  width: 100%;
  padding: 12px;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  color: inherit;
  text-align: start;
  font: inherit;
  cursor: pointer;
}
.list button[aria-current='true'],
.list button:hover {
  background: var(--inset);
}
.list button[aria-current='true'] {
  box-shadow: inset 3px 0 var(--accent);
}
@container (width < 620px) {
  .split {
    grid-template-columns: 1fr;
  }
  .list {
    max-height: 26vh;
  }
}
</style>
