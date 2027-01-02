<script setup lang="ts">
/** Werkzeugvergleich und Tagesverlauf mit denselben Kennzahlen (kosten/26). */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { formatCount, formatDay, formatShare, shareRatio } from '../../costs/format'
import { toolDuration, toolGroup, type ToolAnalysisRow } from '../../costs/tool-analysis'
import CostBar from './CostBar.vue'
import './cost-page.css'

const props = defineProps<{ rows: ToolAnalysisRow[]; total?: ToolAnalysisRow; selected?: string }>()
const emit = defineEmits<{ select: [name: string] }>()
const t = useMessages()
const words = computed(() => t.value.costs.analysis)
const maxTime = computed(() => props.rows.reduce((max, row) => Math.max(max, row.average ?? 0), 0))
const displayed = computed(() => (props.total ? [props.total, ...props.rows] : props.rows))
</script>

<template>
  <div
    class="cost-table-scroll tool-table"
    tabindex="0"
    role="region"
    :aria-label="total ? words.trend : words.compare"
  >
    <table class="cost-table" :aria-label="total ? words.trend : words.compare">
      <thead>
        <tr>
          <th scope="col">{{ total ? words.day : t.costs.columns.tool }}</th>
          <th scope="col" class="end">{{ t.costs.columns.calls }}</th>
          <th scope="col" class="end">{{ words.succeeded }}</th>
          <th scope="col" class="end">{{ t.costs.columns.errors }}</th>
          <th scope="col" class="end">{{ words.unknown }}</th>
          <th scope="col" class="end">{{ words.rate }}</th>
          <th scope="col" class="end">{{ words.timed }}</th>
          <th scope="col" class="end">{{ words.average }}</th>
          <th scope="col" class="end">{{ words.elapsed }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in displayed"
          :key="row === total ? 'total' : row.key"
          :class="{ highlight: row === total || (!total && row.key === selected) }"
        >
          <th scope="row">
            <template v-if="row === total">{{ t.costs.columns.sum }}</template>
            <template v-else-if="total">{{ row.key ? formatDay(row.key, 'long') : words.undated }}</template>
            <template v-else>
              <button
                type="button"
                class="enter-price"
                :aria-pressed="row.key === selected"
                @click="emit('select', row.key)"
              >
                {{ row.key }}
              </button>
              <span class="cost-note">{{ words.groups[toolGroup(row.key)] }}</span>
            </template>
          </th>
          <td class="end">{{ formatCount(row.calls) }}</td>
          <td class="end">{{ formatCount(row.succeeded) }}</td>
          <td class="end">{{ formatCount(row.failed) }}</td>
          <td class="end">{{ formatCount(row.unknown) }}</td>
          <td class="end">
            {{ row.failureRate === undefined ? t.costs.amount.missing : formatShare(row.failureRate) }}
            <CostBar v-if="row !== total && row.failureRate !== undefined" :ratio="row.failureRate" />
          </td>
          <td class="end">{{ formatCount(row.timed) }}</td>
          <td class="end">
            {{ toolDuration(row.average) }}
            <CostBar v-if="row !== total && row.average !== undefined" :ratio="shareRatio(row.average, maxTime)" />
          </td>
          <td class="end">{{ toolDuration(row.timed ? row.durationMs : undefined) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.tool-table {
  max-height: 21rem;
  font-variant-numeric: tabular-nums;
}
thead th {
  position: sticky;
  top: 0;
}
tbody th {
  min-width: 9rem;
  padding: 6px 12px;
  font-weight: 600;
  text-align: left;
}
tbody tr:not(:last-child) th {
  border-bottom: 1px solid var(--line);
}
.highlight {
  background: var(--selected);
}
.enter-price {
  text-align: left;
  overflow-wrap: anywhere;
}
.cost-note {
  display: block;
  font-weight: 400;
}
.cost-bar {
  margin-top: 4px;
}
</style>
