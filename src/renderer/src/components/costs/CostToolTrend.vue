<script setup lang="ts">
/** Zwei gemeinsame Tagesachsen. Die Tabelle darunter bietet alle Werte auch für Screenreader. */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { formatCount, formatDay, formatShare } from '../../costs/format'
import type { CostRange } from '../../costs/range'
import { toolDuration, toolTrend, type ToolAnalysisRow } from '../../costs/tool-analysis'
import CostSumLine from './CostSumLine.vue'

const props = defineProps<{ days: ToolAnalysisRow[]; today: string; range: CostRange; total: ToolAnalysisRow }>()
const t = useMessages()
const words = computed(() => t.value.costs.analysis)
const trend = computed(() => toolTrend(props.days, props.today, props.range))
const plots = computed(() => {
  const chart = trend.value
  if (!chart) return []
  return (['rate', 'average'] as const).map((metric) => ({
    metric,
    scale: metric === 'rate' ? formatShare(1) : toolDuration(chart.peak),
    columns: chart.bars.flatMap((bar) => {
      const height = bar[metric]
      if (height === undefined) return []
      const value = metric === 'rate' ? formatShare(height) : toolDuration(bar.row.average)
      return [
        {
          day: bar.row.key,
          title: [formatDay(bar.row.key, 'long'), value].join(' · '),
          style: { '--x': bar.position, '--width': chart.width, '--height': height }
        }
      ]
    })
  }))
})
const figures = computed(() => {
  const { calls, failed, succeeded, timed, average, failureRate } = props.total
  return [
    { label: t.value.costs.columns.calls, value: formatCount(calls) },
    { label: words.value.results, value: formatCount(failed + succeeded) },
    {
      label: words.value.rate,
      value: failureRate === undefined ? t.value.costs.amount.missing : formatShare(failureRate)
    },
    { label: words.value.timed, value: formatCount(timed) },
    { label: words.value.average, value: toolDuration(average) }
  ]
})
</script>

<template>
  <CostSumLine class="summary" :figures="figures" />
  <div v-if="trend" class="chart" aria-hidden="true">
    <template v-for="{ metric, scale, columns } in plots" :key="metric">
      <div>
        <strong>{{ words[metric] }}</strong>
        <span>{{ scale }}</span>
      </div>
      <div class="plot">
        <span v-for="column in columns" :key="column.day" class="column" :style="column.style" :title="column.title" />
      </div>
    </template>
    <div class="dates">
      <span>{{ formatDay(trend.first, 'long') }}</span>
      <span v-if="trend.first !== trend.last">{{ formatDay(trend.last, 'long') }}</span>
    </div>
  </div>
  <p v-if="trend" class="cost-footnote">{{ words.gaps }}</p>
</template>

<style scoped>
.summary {
  margin-bottom: 0;
}
.cost-footnote {
  margin-bottom: 10px;
}
.chart {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: start;
  gap: 8px 12px;
  color: var(--muted);
  font-size: var(--text-s);
}
strong {
  display: block;
  color: var(--text);
}
.plot {
  position: relative;
  height: 54px;
  background: var(--inset);
  border-block: 1px solid var(--line);
}
.column {
  position: absolute;
  bottom: 0;
  left: calc(100% * var(--x));
  width: clamp(1px, calc(100% * var(--width)), 34px);
  height: max(2px, calc(100% * var(--height)));
  background: var(--muted);
  transform: translateX(-50%);
}
.dates {
  grid-column: 2;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
