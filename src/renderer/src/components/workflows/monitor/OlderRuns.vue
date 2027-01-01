<script setup lang="ts">
/** Die abgelegten Läufe der letzten 90 Tage unter denen des Journals, nach dem Tag ihres Endes (checks/07). */
import { computed, ref, shallowRef } from 'vue'
import { api } from '../../../app/api'
import { useMessages } from '../../../composables/use-i18n'
import { useViewStore } from '../../../stores/view'
import { useWorkflowRunsStore } from '../../../stores/workflow-runs'
import type { RunSummary } from '../../../../../shared/workflows/run-report'

const store = useWorkflowRunsStore()
const view = useViewStore()
const t = useMessages()
const l = computed(() => t.value.workflows.monitor.older)
const runs = shallowRef<RunSummary[]>()
const more = ref(true)
const busy = ref(false)
const failed = ref(false)

const endOf = (run: RunSummary) => new Date(run.endedAt ?? run.startedAt)
const days = computed(() => {
  // Was inzwischen wieder im Journal steht, zeigt schon die Liste darüber.
  const listed = new Set(store.items.map(({ run }) => run.runId))
  const found = new Map<string, RunSummary[]>()
  for (const run of runs.value ?? []) {
    const day = endOf(run).toLocaleDateString()
    if (!listed.has(run.runId)) found.set(day, [...(found.get(day) ?? []), run])
  }
  return [...found]
})

/** Die erste Seite beginnt nach dem ältesten Lauf der Liste. */
async function load() {
  const after = runs.value?.at(-1)?.runId ?? store.items.at(-1)?.run.runId
  busy.value = true
  try {
    const answer = await api.workflowRuns.older(after === undefined ? {} : { after })
    failed.value = 'reason' in answer
    if ('reason' in answer) return
    runs.value = [...(runs.value ?? []), ...answer.runs]
    more.value = answer.more
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section v-for="[day, rows] in days" :key="day" :aria-label="day">
    <h4>{{ day }}</h4>
    <button
      v-for="run in rows"
      :key="run.runId"
      type="button"
      class="button quiet older"
      @click="view.navigate({ type: 'workflows', run: run.runId })"
    >
      <span class="truncate">{{ run.workflow.name }} · {{ run.workflow.version }}</span>
      <span>{{ t.workflows.canvas.simulation.states[run.status] }}</span>
      <time :datetime="endOf(run).toISOString()">{{ endOf(run).toLocaleTimeString() }}</time>
    </button>
  </section>
  <p v-if="failed" role="alert">{{ l.failed }}</p>
  <p v-else-if="runs && !more && !days.length" role="status">{{ l.none }}</p>
  <button v-if="more" type="button" class="button quiet" :disabled="busy" @click="load">
    {{ runs ? l.more : l.show }}
  </button>
</template>
<style scoped>
h4 {
  margin: 10px 0 2px;
  color: var(--muted);
  font-size: var(--text-m);
}
.older {
  width: 100%;
  display: flex;
  gap: 12px;
  justify-content: flex-start;
}
time {
  margin-left: auto;
  color: var(--muted);
}
</style>
