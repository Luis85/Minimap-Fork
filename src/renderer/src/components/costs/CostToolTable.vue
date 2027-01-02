<script setup lang="ts">
/** Werkzeugvergleich und Tagesverlauf mit denselben Kennzahlen (kosten/26). */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { formatCount, formatDay, formatShare } from '../../costs/format'
import { toolDuration, toolGroup, type ToolAnalysisRow } from '../../costs/tool-analysis'
import './cost-page.css'

const props = defineProps<{ rows: ToolAnalysisRow[]; total?: ToolAnalysisRow; selected?: string }>()
const emit = defineEmits<{ select: [name: string] }>()
const t = useMessages()
const words = computed(() => t.value.costs.analysis)
const title = computed(() => (props.total ? words.value.trend : words.value.compare))
const displayed = computed(() => {
  const rows = props.total ? [props.total, ...props.rows] : props.rows
  return rows.map((row) => ({
    ...row,
    id: row === props.total ? 'total' : row.key,
    label: row === props.total ? t.value.costs.columns.sum : formatDay(row.key, 'long') || words.value.undated,
    highlight: row === props.total || (!props.total && row.key === props.selected),
    rate: row.failureRate === undefined ? t.value.costs.amount.missing : formatShare(row.failureRate),
    elapsed: toolDuration(row.timed ? row.durationMs : undefined)
  }))
})
</script>

<template>
  <div class="cost-table-scroll tool-table" tabindex="0" role="region" :aria-label="title">
    <table class="cost-table" :aria-label="title">
      <thead>
        <tr>
          <th scope="col">{{ total ? words.day : t.costs.columns.tool }}</th>
          <th scope="col" class="end">{{ t.costs.columns.calls }}</th>
          <th scope="col" class="end">{{ words.rate }}</th>
          <th scope="col" class="end">{{ words.average }}</th>
          <th scope="col" class="end">{{ words.elapsed }}</th>
          <th scope="col" class="end">{{ words.unknown }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in displayed" :key="row.id" :class="{ highlight: row.highlight }">
          <th scope="row">
            <template v-if="total">{{ row.label }}</template>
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
          <td class="end">
            {{ formatCount(row.calls) }}
            <span class="cost-note">{{ words.succeeded }} {{ formatCount(row.succeeded) }}</span>
          </td>
          <td class="end">
            {{ row.rate }}
            <span class="cost-note">{{ t.costs.columns.errors }} {{ formatCount(row.failed) }}</span>
          </td>
          <td class="end">
            {{ toolDuration(row.average) }}
            <span class="cost-note">{{ words.timed }} {{ formatCount(row.timed) }}</span>
          </td>
          <td class="end">{{ row.elapsed }}</td>
          <td class="end">{{ formatCount(row.unknown) }}</td>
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
  min-width: 7rem;
  padding: 6px 12px;
  font-weight: 600;
  text-align: left;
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
@container cost-page (max-width: 820px) {
  .cost-table th,
  .cost-table td {
    padding: 7px 6px;
  }
  .cost-table .cost-note {
    white-space: normal;
  }
}
</style>
