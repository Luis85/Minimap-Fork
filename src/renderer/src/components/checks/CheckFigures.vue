<script setup lang="ts">
/** Ein Check: seine Werte im Zeitraum, der Verlauf und bei einer Gruppe der Anteil jedes ihrer Checks. */
import { computed } from 'vue'
import { durationWord, formatShare } from '../../costs/format'
import CheckHistory from './CheckHistory.vue'
import type { CheckMetrics } from '../../composables/use-check-metrics'
import { useCheckWords } from '../../composables/use-check-words'

const props = defineProps<{ check: CheckMetrics }>()
const words = useCheckWords()
const time = (ms: number | undefined) => (ms === undefined ? words.value.none : durationWord(ms))
const values = computed(() => {
  const { lastMs, typicalMs, longestMs, failedShare } = props.check
  return [
    [words.value.last, time(lastMs)],
    [words.value.typical, time(typicalMs)],
    [words.value.longest, time(longestMs)],
    [words.value.failed, failedShare === undefined ? words.value.none : formatShare(failedShare)]
  ]
})
/** Was nicht zur Laufzeit zählt, steht getrennt. */
const apart = computed(() => {
  const { cancelled, broken } = props.check
  const runs = [cancelled && words.value.cancelled(cancelled), broken && words.value.broken(broken)].filter(Boolean)
  return runs.length ? words.value.apart(runs.join(', ')) : ''
})
const parts = computed(() => {
  const all = props.check.parts ?? []
  const sum = all.reduce((total, { typicalMs }) => total + typicalMs, 0)
  return all.map((part) => ({ ...part, share: sum ? part.typicalMs / sum : 0 }))
})
</script>
<template>
  <section class="figures">
    <h2>{{ check.title ?? check.name }}</h2>
    <dl>
      <div v-for="[label, value] in values" :key="label">
        <dt>{{ label }}</dt>
        <dd>{{ value }}</dd>
      </div>
    </dl>
    <p v-if="check.slowerSince" class="slower">{{ words.slower(check.slowerSince.slice(0, 7)) }}</p>
    <CheckHistory v-if="check.history?.length" :runs="check.history" :mark="check.slowerSince" />
    <p v-if="apart" class="muted">{{ apart }}</p>
    <p class="muted">{{ words.counted }}</p>
    <template v-if="parts.length">
      <h2>{{ words.parts }}</h2>
      <ul>
        <li v-for="part in parts" :key="part.name" class="part">
          <span>{{ part.title ?? part.name }}</span>
          <span class="bar"><span :style="{ width: `${part.share * 100}%` }"></span></span>
          <span class="muted">{{ `${formatShare(part.share)} · ${durationWord(part.typicalMs)}` }}</span>
        </li>
      </ul>
    </template>
  </section>
</template>
<style scoped>
.figures {
  margin-top: 20px;
}
h2 {
  margin: 16px 0 4px;
  font-size: var(--text-l);
}
dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
  margin: 12px 0;
}
dt {
  color: var(--muted);
  font-size: var(--text-s);
}
dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}
p {
  margin: 4px 0;
}
.slower {
  color: var(--amber);
}
.muted {
  color: var(--muted);
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.part {
  display: grid;
  grid-template-columns: minmax(72px, 1fr) 3fr auto;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  overflow-wrap: anywhere;
}
.bar > span {
  display: block;
  height: 10px;
  border-radius: 2px;
  background: var(--blue);
}
</style>
