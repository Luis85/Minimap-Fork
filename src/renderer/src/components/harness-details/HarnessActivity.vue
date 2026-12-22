<script setup lang="ts">
import { computed } from 'vue'
import { timeSpan, clockTime, formatElapsed } from './run-time'
import { useHarnessMessages } from '../../composables/use-harness-messages'
import { currentLocale } from '../../composables/use-i18n'
import type { Turn } from '../../../../shared/harness/turns'
const props = defineProps<{ turn: Turn; visible: boolean }>()
const messages = useHarnessMessages()
const c = computed(() => messages.value.harnessDetails)
const scale = computed(() => timeSpan(props.turn))
function duration(value?: number) {
  return value == null ? c.value.unknown : formatElapsed(value, currentLocale(), c.value)
}
function measured(step: Turn['steps'][number]) {
  if (step.duration != null) return step.duration
  const end = props.turn.sampledAt
  if (end == null || step.at == null || !['running', 'pending'].includes(step.state)) return undefined
  return Math.max(0, end - step.at)
}
function position(step: Turn['steps'][number]) {
  const { start, span } = scale.value
  if (step.at == null || start === null || !span) return undefined
  return { left: (100 * (step.at - start)) / span + '%', width: (100 * (measured(step) ?? 0)) / span + '%' }
}
function state(text: string) {
  return Object.entries(c.value).find(([key]) => key === text)?.[1] ?? text
}
</script>
<template>
  <p>{{ scale.span ? c.overlap : c.noScale }}</p>
  <ol>
    <li v-for="(step, i) in turn.steps" :key="i">
      <div class="action">
        <time>{{ clockTime(step.at, currentLocale()) || c.undated }}</time>
        <strong>{{ c[step.action ?? step.kind] }}</strong>
        <span>{{ state(step.state) }}</span>
        <span class="track" aria-hidden="true"
          ><i v-if="position(step)" :style="position(step)" :class="[step.state, step.action ?? step.kind]"
        /></span>
        <span>{{ duration(measured(step)) }}</span>
      </div>
      <template v-if="visible"
        ><strong>{{ step.name }}</strong>
        <pre v-if="step.output">{{ step.output }}</pre>
      </template>
    </li>
    <li v-if="!turn.steps.length">{{ c.unknown }}</li>
  </ol>
</template>
<style scoped>
ol {
  padding: 0;
  list-style: none;
  font-variant-numeric: tabular-nums;
}
li {
  padding: 12px 0;
  border-top: 1px solid var(--line);
}
.action {
  display: grid;
  align-items: center;
  gap: 12px;
  grid-template-columns: minmax(7ch, auto) 1fr 1fr minmax(80px, 2fr) minmax(7ch, auto);
}
time,
span,
p {
  color: var(--muted);
}
.track {
  position: relative;
  background: var(--line);
  height: 5px;
  border-radius: 4px;
  overflow: hidden;
}
i {
  position: absolute;
  height: 100%;
  min-width: 3px;
  background: var(--accent);
  border-radius: 4px;
}
i.read {
  background: var(--stage-teal);
}
i.permission,
i.file {
  background: var(--stage-violet);
}
i.failed {
  background: var(--danger);
}
@container (max-width:980px) {
  .action {
    grid-template-columns: auto 1fr 1fr auto;
    gap: 6px;
  }
  .track {
    grid-row: 2;
    grid-column: 1/-1;
  }
}
@container (max-width:460px) {
  .action {
    grid-template-columns: 1fr 1fr;
  }
  .track {
    grid-row: 3;
  }
}
</style>
