<script setup lang="ts">
/** Lokale Aufrufe nach Session und Gruppe; ein Werkzeug grenzt den Verlauf ein (kosten/26). */
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { CostContext } from '../../costs/cost-totals'
import { formatCount } from '../../costs/format'
import { TOOL_GROUPS, toolAnalysis, toolGroup, toolSessions, type ToolGroup } from '../../costs/tool-analysis'
import CostSegmented from './CostSegmented.vue'
import CostToolTrend from './CostToolTrend.vue'
import CostToolTable from './CostToolTable.vue'
import CostToolDetails from './CostToolDetails.vue'

const props = defineProps<{ context: CostContext }>()
const t = useMessages()
const words = computed(() => t.value.costs.analysis)
const group = ref<ToolGroup>('all')
const session = ref('')
const selected = ref('')
const open = ref(false)

const stats = computed(() => {
  const { data, days } = props.context
  const rows = data.toolStats ?? []
  return days ? rows.filter((row) => days(row.day)) : rows
})
const calls = computed(() => stats.value.reduce((sum, row) => sum + row.calls, 0))
const sessions = computed(() => (open.value ? toolSessions(stats.value) : []))
const filtered = computed(() =>
  stats.value.filter(
    (row) =>
      (!session.value || row.sessionId === session.value) &&
      (group.value === 'all' || toolGroup(row.name) === group.value)
  )
)
const analysis = computed(() => toolAnalysis(filtered.value, selected.value))

watch(sessions, (rows) => {
  if (open.value && !rows.some((row) => row.id === session.value)) session.value = ''
})
watch(filtered, (rows) => {
  if (!rows.some((row) => row.name === selected.value)) selected.value = ''
})
</script>

<template>
  <section class="cost-section tool-analysis" :aria-label="words.title">
    <div class="cost-section-head">
      <h2>
        <button type="button" class="button quiet" :aria-expanded="open" @click="open = !open">
          <span aria-hidden="true">{{ open ? '▾' : '▸' }}</span>
          {{ words.title }}
        </button>
      </h2>
      <span class="muted">{{ t.costs.meta.thisMachine }} · {{ t.costs.columns.calls }} {{ formatCount(calls) }}</span>
    </div>
    <template v-if="open">
      <div class="filters">
        <CostSegmented
          v-model="group"
          :choices="TOOL_GROUPS"
          :choice-label="(key) => words.groups[key]"
          :label="words.group"
        />
        <label>
          {{ t.costs.columns.session }}
          <select v-model="session">
            <option value="">{{ words.sessions }}</option>
            <option v-for="{ id, provider } in sessions" :key="id" :value="id">
              {{ [provider, context.data.names.sessions[id]?.title, id].filter(Boolean).join(' · ') }}
            </option>
          </select>
        </label>
      </div>
      <p class="cost-footnote">{{ words.period }}</p>
      <template v-if="analysis.tools.length">
        <h3>{{ words.compare }}</h3>
        <CostToolTable
          :rows="analysis.tools"
          :selected="selected"
          @select="selected = selected === $event ? '' : $event"
        />
        <div class="filters">
          <h3>{{ words.trend }}</h3>
          <label>
            {{ t.costs.columns.tool }}
            <select v-model="selected">
              <option value="">{{ words.tools }}</option>
              <option v-for="tool in analysis.tools" :key="tool.key" :value="tool.key">{{ tool.key }}</option>
            </select>
          </label>
        </div>
        <CostToolTrend
          :days="analysis.days"
          :total="analysis.total"
          :range="context.range"
          :today="context.data.today"
        />
        <CostToolTable :rows="analysis.days" :total="analysis.total" />
        <p class="cost-footnote">{{ words.note }}</p>
      </template>
      <p v-else class="notice" role="status">{{ words.empty }}</p>
      <CostToolDetails :context="context" :session="session" :group="group" :selected="selected" />
    </template>
  </section>
</template>

<style scoped>
.tool-analysis {
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
}
.cost-section-head {
  margin: 0;
}
h2 .button {
  padding-inline: 0 8px;
  color: var(--text);
  font: inherit;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 10px 0;
}
.filters :deep(.segmented) {
  flex-wrap: wrap;
}
label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--muted);
  font-size: var(--text-s);
}
select {
  min-width: 0;
  max-width: 26rem;
}
h3 {
  margin: 12px 0 8px;
  font-size: var(--text-m);
}
.filters h3 {
  margin: 0;
}
.cost-footnote {
  max-width: none;
  margin-bottom: 8px;
}
</style>
