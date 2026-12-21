<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { traceView, traceDetails, type TraceHistory } from '../../system-monitor/trace-history'

const props = defineProps<{ history: TraceHistory }>()
const messages = useMessages()
const monitor = computed(() => messages.value.systemMonitor)
const t = computed(() => monitor.value.trace)
const source = ref(0)
const seconds = ref(60)
const result = ref<'' | 'ok' | 'unavailable'>('')
const selected = ref('')
const view = computed(() =>
  traceView(props.history, { source: source.value, seconds: seconds.value, result: result.value })
)
const current = computed(() =>
  selected.value ? view.value.traces.find((row) => row.traceId === selected.value) : view.value.traces[0]
)
const steps = computed(() => traceDetails(props.history, current.value?.traceId ?? ''))
const available = computed(
  () => props.history.ticks.some((tick) => tick.steps.length) || !!selected.value || !!source.value
)
</script>

<template>
  <details v-if="available" class="trace-history">
    <summary>{{ t.history }}</summary>
    <div class="filters">
      <label
        >{{ t.source }}
        <select v-model="source" name="source">
          <option :value="0">{{ t.all }}</option>
          <option v-for="instance in view.sources" :key="instance" :value="instance">
            {{ monitor.title }} · {{ instance }} {{ instance === view.active ? '' : t.inactive }}
          </option>
        </select>
      </label>
      <label
        >{{ t.period }}
        <select v-model="seconds" name="period">
          <option v-for="n in [10, 30, 60]" :key="n" :value="n">{{ t.seconds(n) }}</option>
        </select>
      </label>
      <label
        >{{ t.result }}
        <select v-model="result" name="result">
          <option value="">{{ t.all }}</option>
          <option v-for="(label, key) in t.outcome" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
    </div>
    <div class="stats">
      <table :aria-label="t.history">
        <thead>
          <tr>
            <th scope="col">{{ t.operationLabel }}</th>
            <th scope="col">{{ t.count }}</th>
            <th scope="col">{{ t.errors }}</th>
            <th scope="col">{{ t.measured }}</th>
            <th scope="col">{{ t.missing }}</th>
            <th scope="col">{{ t.mean }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in view.stats" :key="row.operation">
            <th scope="row">{{ t.operation[row.operation] }}</th>
            <td>{{ row.count }}</td>
            <td>{{ row.errors }}</td>
            <td>{{ row.measured }}</td>
            <td>{{ row.missing }}</td>
            <td>{{ row.mean === undefined ? t.noDuration : t.duration(row.mean) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>{{ t.gaps(view.missing, history.dropped) }}</p>
    <label
      >{{ t.trace }}
      <select name="trace" v-model="selected">
        <option value="">{{ t.latest }}</option>
        <option v-if="selected && !current" :value="selected">{{ selected }}</option>
        <option v-for="row in view.traces" :key="row.traceId" :value="row.traceId">
          {{ t.time(row.timestamp) }} · {{ monitor.title }} {{ row.instance }} · {{ row.traceId.slice(0, 8) }}
        </option>
      </select>
    </label>
    <article v-if="current">
      <p>{{ t.time(current.timestamp) }} · {{ monitor.title }} {{ current.instance }} · {{ current.traceId }}</p>
      <div v-for="step in steps" :key="step.spanId" class="step">
        <strong>{{ t.operation[step.operation] }}</strong> · {{ t.duration(step.durationMs) }} ·
        {{ t.level[step.level] }} · {{ t.outcome[step.outcome] }}
        <div v-if="step.parent">{{ t.parent }} · {{ t.operation[step.parent] }}</div>
        <div v-if="step.children.length">
          {{ t.children }} · {{ step.children.map((name) => t.operation[name]).join(', ') }}
        </div>
      </div>
    </article>
    <p v-else>{{ selected ? t.outside : t.empty }}</p>
  </details>
  <p v-else>{{ t.gaps(view.missing, history.dropped) }}</p>
</template>

<style scoped>
.trace-history {
  margin-block: 16px;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
summary {
  font-weight: 600;
  cursor: pointer;
}
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: 12px;
  margin-block: 12px;
}
label {
  display: grid;
  gap: 4px;
  min-width: 0;
}
select {
  width: 100%;
  min-width: 0;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  padding: 6px 8px;
}
label,
p,
.step div,
thead {
  color: var(--muted);
  font-size: var(--text-s);
}
.stats {
  overflow: auto;
}
table {
  border-collapse: collapse;
  width: 100%;
  white-space: nowrap;
}
th,
td {
  padding: 6px 8px;
  text-align: end;
  border-bottom: 1px solid var(--line);
}
th:first-child {
  text-align: start;
}
th {
  font-weight: 600;
}
.step {
  padding-block: 6px;
  border-top: 1px solid var(--line);
}
</style>
