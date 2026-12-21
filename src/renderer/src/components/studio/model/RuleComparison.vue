<script setup lang="ts">
import { markingDecision, THRESHOLDS } from '../../../../../shared/studio/marking-rule'
import { useProductMessages } from '../../../composables/use-product-messages'
defineProps<{ rows: { label: string; gap: number }[] }>()
const t = useProductMessages()
function outcome(second: number, gap: number) {
  const result = markingDecision(95, second, true, gap)
  return result === 'missing' ? t.value.missingTarget : t.value[result]
}
</script>
<template>
  <div class="scroll">
    <table :aria-label="t.compare">
      <thead>
        <tr>
          <th>{{ t.version }}</th>
          <th>{{ t.minimum }}</th>
          <th v-for="second in [64, 65, 66]" :key="second">95 / {{ second }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.label">
          <th>{{ row.label }}</th>
          <td>{{ row.gap }}</td>
          <td
            v-for="second in [64, 65, 66]"
            :key="second"
            :class="{ changed: outcome(second, row.gap) !== outcome(second, THRESHOLDS.gap) }"
          >
            {{ outcome(second, row.gap) }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
<style scoped>
.scroll {
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
th,
td {
  text-align: start;
  padding: 9px 10px;
  border-bottom: 1px solid var(--line);
}
thead th {
  font-weight: 500;
  color: var(--muted);
  background: var(--inset);
}
.changed {
  font-weight: 650;
  box-shadow: inset 0 -2px var(--accent);
}
</style>
