<script setup lang="ts">
import { prStages, type PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePrChange } from '../../composables/use-pr-change'
import { usePullRequestsStore } from '../../stores/pull-requests'
import PrProblem from './PrProblem.vue'
import { computed } from 'vue'
import { active, nameOf } from '../../pull-requests/list'
const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const { problem, change } = usePrChange()
const t = usePrMessages()
const m = computed(() => t.value.pullRequests)
const busy = computed(() => store.saving || store.loading)
function stageChange(event: Event) {
  const el = event.target
  if (!(el instanceof HTMLSelectElement)) return
  const stage = prStages.find((s) => s === el.value)
  el.value = props.pr.stage ?? ''
  if (stage) void change({ kind: 'stage', id: props.pr.id, stage })
}
</script>
<template>
  <div class="pr-row">
    <h1 tabindex="-1">{{ nameOf(pr) }}</h1>
    <button
      class="button quiet"
      :aria-pressed="pr.favorite"
      :aria-label="m.favorite"
      :disabled="busy"
      @click="change({ kind: 'favorite', id: pr.id })"
    >
      {{ pr.favorite ? '★' : '☆' }}
    </button>
  </div>
  <div class="pr-row meta">
    <label v-if="active(pr)"
      >{{ m.stageLocal }}
      <select :value="pr.stage ?? ''" @change="stageChange" :disabled="busy">
        <option disabled value="">{{ m.unknown }}</option>
        <option v-for="s in prStages" :key="s" :value="s">{{ m.stages[s] }}</option>
      </select>
    </label>
    <span v-else>{{ pr.merged ? m.merged : m.closed }}</span>
  </div>
  <PrProblem :reason="problem" />
</template>
<style scoped>
.meta {
  font-size: var(--text-s);
  margin: 12px 0;
}
</style>
