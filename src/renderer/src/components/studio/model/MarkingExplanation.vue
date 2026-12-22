<script setup lang="ts">
import { validMarkingScore } from '../../../studio/marking-score'
import { computed, ref } from 'vue'
import { markingTable } from '../../../../../shared/studio/marking-definition'
import { explainMarking, markingDistance } from '../../../../../shared/studio/marking-rule'
import { currentLanguage } from '../../../composables/use-i18n'
import { useModelRules } from '../../../composables/use-model-rules'
import { useProductMessages } from '../../../composables/use-product-messages'

const props = defineProps<{ gap: number; variant: string; activeGap: number | undefined }>()
const t = useModelRules()
const labels = useProductMessages()
const words = computed(() => t.value.explanation)
const top = ref(95)
const second = ref(64)
const single = ref(false)
const keyed = ref(true)
const inputs = computed(() => {
  if (!validMarkingScore(top.value)) return undefined
  if (!single.value && (!validMarkingScore(second.value) || second.value > top.value)) return undefined
  return [top.value, single.value ? undefined : second.value, keyed.value] as const
})
const sample = computed(() => {
  const values = inputs.value
  if (!values) return undefined
  const explanation = explainMarking(...values, props.gap)
  const active = props.activeGap
  const live = active === undefined || active === props.gap ? undefined : explainMarking(...values, active)
  const distance = markingDistance(values[0], values[1]).toLocaleString(currentLanguage(), { maximumFractionDigits: 1 })
  return { explanation, live, distance }
})

type Check = (typeof markingTable.rows)[number]['when'][number]
const operators = { gte: '≥', lt: '<' }
function condition(check: Check) {
  if (check.op === 'is') return check.value ? t.value[check.fact] : words.value.noKey
  const fact = check.fact === 'distance' ? words.value.distance : t.value[check.fact]
  const threshold = { ...markingTable.parameters, gap: props.gap }[check.value]
  return [fact, operators[check.op], threshold].join(' ')
}
const rows = computed(() => {
  const checks = sample.value?.explanation.trace
  const ordered = [...markingTable.rows, markingTable.fallback]
  return ordered.map((row) => {
    const step = checks?.find((one) => one.id === row.id)
    return {
      id: row.id,
      text: 'when' in row ? row.when.map(condition).join(' · ') : words.value.otherwise,
      outcome: t.value[row.result],
      matched: step?.matched,
      status: !step ? words.value.skipped : step.matched ? words.value.matched : words.value.missed
    }
  })
})
</script>
<template>
  <details class="explanation">
    <summary>{{ words.title }}</summary>
    <p>{{ words.guide }}</p>
    <div class="examples">
      <label>{{ t.top }} <input type="number" v-model.number="top" step="0.1" min="0" max="100" /></label>
      <label
        >{{ t.second }} <input type="number" v-model.number="second" step="0.1" min="0" :max="top" :disabled="single"
      /></label>
      <label><input type="checkbox" v-model="single" /> {{ words.single }}</label>
      <label><input type="checkbox" v-model="keyed" /> {{ t.keyed }}</label>
    </div>
    <p v-if="single">{{ words.noSecond }}</p>
    <p v-if="!sample" role="alert">{{ words.invalid }}</p>
    <template v-else>
      <output>
        <small>{{ words.distance }} {{ sample.distance }}</small>
        <strong>{{ variant }} · {{ t.gap }} {{ gap }} → {{ t[sample.explanation.decision] }}</strong>
        <span v-if="sample.live"
          >{{ labels.active }} · {{ t.gap }} {{ activeGap }} → {{ t[sample.live.decision] }}</span
        >
      </output>
      <div class="scroll">
        <table :aria-label="words.title">
          <thead>
            <tr>
              <th>{{ words.condition }}</th>
              <th>{{ t.result }}</th>
              <th>{{ words.status }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id" :aria-current="row.matched">
              <th scope="row">{{ row.text }}</th>
              <td>{{ row.outcome }}</td>
              <td>{{ row.status }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </details>
</template>
<style scoped>
.explanation {
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  padding: 12px;
}
summary {
  cursor: pointer;
  font-weight: 600;
}
p,
thead {
  color: var(--muted);
}
.examples,
output,
label {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.examples,
output {
  gap: 12px 20px;
}
input[type='number'] {
  width: 5.5em;
}
output {
  margin: 16px 0 8px;
}
.scroll {
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
  font-size: var(--text-s);
}
th,
td {
  text-align: start;
  padding: 9px 10px;
  border-bottom: 1px solid var(--line);
  font-weight: 400;
}
tbody tr[aria-current='true'] {
  background: var(--inset);
  box-shadow: inset 3px 0 var(--accent);
}
tr[aria-current='true'] td {
  font-weight: 650;
}
</style>
