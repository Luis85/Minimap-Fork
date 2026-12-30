<script setup lang="ts">
/** Die Laufzeiten der Checks dieses Ordners (checks/08): alle mit ihrer typischen Dauer, darunter der gewählte. */
import { computed, useTemplateRef } from 'vue'
import { useInvestigation } from '../../composables/use-investigation'
import { useMessages } from '../../composables/use-i18n'
import { usePageHeading } from '../../composables/use-page-heading'
import { durationWord } from '../../costs/format'
import CheckFigures from './CheckFigures.vue'
import { PERIODS, useCheckMetrics, type CheckMetrics } from '../../composables/use-check-metrics'
import { useCheckWords } from '../../composables/use-check-words'

const props = defineProps<{ hidden?: boolean }>()
const t = useMessages()
const words = useCheckWords()
usePageHeading(useTemplateRef<HTMLElement>('heading'))
const { days, list, detail, selected, unread, load, show } = useCheckMetrics(() => !!props.hidden)
useInvestigation().receive('checkDurations', () => !props.hidden, show)
const empty = computed(() => !unread.value && list.value?.length === 0)
const typical = ({ typicalMs }: CheckMetrics) =>
  typicalMs === undefined ? words.value.noTypical : words.value.typicalOf(durationWord(typicalMs))
</script>
<template>
  <section class="page" :aria-label="t.checks.durations">
    <header>
      <div class="title-row">
        <h1 ref="heading" class="page-title" tabindex="-1">{{ t.checks.durations }}</h1>
        <div class="segmented" role="group" :aria-label="words.period">
          <button v-for="one in PERIODS" :key="one" type="button" :aria-pressed="days === one" @click="days = one">
            {{ words.days(one) }}
          </button>
        </div>
      </div>
    </header>
    <div class="body">
      <p v-if="unread" role="alert">
        {{ words.unread }} <button type="button" class="button small" @click="load">{{ words.retry }}</button>
      </p>
      <p v-else-if="empty">{{ words.empty }}</p>
      <ul>
        <li v-for="check in list" :key="check.name">
          <button type="button" class="line" :aria-pressed="check.name === selected" @click="show(check.name)">
            <span class="name"
              >{{ check.title ?? check.name }}<small>{{ words.runs(check.runs, check.failed) }}</small></span
            >
            <span class="typical">{{ typical(check) }}</span>
          </button>
        </li>
      </ul>
      <CheckFigures v-if="detail" :key="detail.name" :check="detail" />
    </div>
  </section>
</template>
<style scoped>
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  border-bottom: 1px solid var(--line);
}
.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 44px;
  padding: 8px;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.line:hover {
  background: var(--hover);
}
.line[aria-pressed='true'] {
  background: var(--selected);
}
.name {
  min-width: 0;
  overflow-wrap: anywhere;
}
small {
  display: block;
  color: var(--muted);
}
.typical {
  flex: none;
  font-variant-numeric: tabular-nums;
}
</style>
