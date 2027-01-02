<script setup lang="ts">
/** Der Verlauf eines Checks als Balken, ältester Lauf zuerst; darunter der gewählte Lauf in Worten. */
import { computed, ref } from 'vue'
import { durationWord } from '../../costs/format'
import { useViewStore } from '../../stores/view'
import type { CheckRun } from '../../composables/use-check-metrics'
import { useCheckWords } from '../../composables/use-check-words'

const props = defineProps<{ runs: readonly CheckRun[]; mark: string | undefined }>()
const view = useViewStore()
const words = useCheckWords()
const chosen = ref<string>()
const shown = computed(() => props.runs.find(({ run }) => run === chosen.value) ?? props.runs.at(-1))
const highest = computed(() => Math.max(1, ...props.runs.map(({ durationMs }) => durationMs)))
/** Der erste bestandene Lauf auf diesem Commit: Ab ihm rechnet `slowerSince`. */
const marked = computed(
  () => props.mark && props.runs.find(({ commit, state }) => commit === props.mark && state === 'passed')?.run
)
const height = ({ durationMs }: CheckRun) => `${Math.max(4, (durationMs / highest.value) * 100)}%`
const inWords = ({ commit, uncommitted, durationMs, state }: CheckRun) =>
  [
    commit && words.value.commit(commit.slice(0, 7)),
    uncommitted && words.value.uncommitted,
    durationWord(durationMs),
    words.value.states[state]
  ]
    .filter(Boolean)
    .join(' · ')
</script>
<template>
  <div class="history" role="group" :aria-label="words.history">
    <button
      v-for="one in runs"
      :key="one.run"
      type="button"
      :class="[one.state, { mark: one.run === marked }]"
      :aria-pressed="one.run === shown?.run"
      :aria-label="inWords(one)"
      @click="chosen = one.run"
    >
      <span :style="{ height: height(one) }"></span>
    </button>
  </div>
  <p v-if="shown" class="shown">
    {{ inWords(shown) }}
    <button type="button" class="button small" @click="view.navigate({ type: 'workflows', run: shown.run })">
      {{ words.openRun }}
    </button>
  </p>
</template>
<style scoped>
.history {
  display: flex;
  align-items: stretch;
  gap: 2px;
  height: 140px;
  margin-top: 12px;
  overflow-x: auto;
}
.history button {
  display: flex;
  flex: 1;
  align-items: flex-end;
  min-width: 5px;
  max-width: 48px;
  padding: 0;
  border: 0;
  border-left: 1px dashed transparent;
  background: none;
  cursor: pointer;
}
.history .mark {
  border-left-color: var(--amber);
}
.history button > span {
  width: 100%;
  border-radius: 2px 2px 0 0;
  background: var(--blue);
  opacity: 0.6;
}
.history .failed > span {
  background: var(--red);
}
.history :is(.cancelled, .broken) > span {
  background: var(--hidden);
}
.history button:is(:hover, [aria-pressed='true']) > span {
  opacity: 1;
}
.shown {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--muted);
}
</style>
