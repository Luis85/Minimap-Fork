<script setup lang="ts">
import PrOptionsEditor from './PrOptionsEditor.vue'
import { effectiveOptions, type PrOptionView } from '../../../../shared/autopilot/pr-options'
import PrAutomationPlan from './PrAutomationPlan.vue'
import { computed, ref, watch } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import type { PrPreview, PrOutcome, PrBatch } from '../../../../shared/autopilot/pull-request'
import { runWord } from '../../../../shared/autopilot/run-word'
import { useMessages } from '../../composables/use-i18n'
import { usePrChange } from '../../composables/use-pr-change'
import { usePullRequestsStore } from '../../stores/pull-requests'
import PrProblem from './PrProblem.vue'
import { useAutopilotStore } from '../../stores/autopilot'
import { useWorkflowRunsStore } from '../../stores/workflow-runs'
import { texts } from '../../workflows/autopilots/texts'
import type { AutopilotRunView } from '../../../../shared/autopilot/runs'

const emit = defineEmits<{ prepare: [text: string] }>()
const options = ref<PrOptionView>()
const policy = computed(() => options.value && effectiveOptions(options.value))
function updated(next: PrOptionView | undefined) {
  options.value = next
  plan.value = undefined
}
const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const { problem, change } = usePrChange()
const pilot = useAutopilotStore()
const workflows = useWorkflowRunsStore()
const t = useMessages()
const m = computed(() => t.value.autopilot.pr)

const busy = ref(false)
const plan = ref<PrPreview>()
const result = ref<PrOutcome>()
const runs = computed(() => pilot.view?.runs.filter((run) => run.pullRequest?.id === props.pr.id) ?? [])
const wordOf = (run: AutopilotRunView) =>
  run.end === undefined && workflows.stack?.haltedTickets.includes(run.ticket)
    ? texts().states.halted
    : runWord(t.value.status, run)
let generation = 0
watch(
  [() => props.pr.id, () => store.selection],
  () => {
    generation++
    plan.value = undefined
    result.value = undefined
    busy.value = false
  },
  { flush: 'sync' }
)
function begin() {
  const here = store.staysHere()
  const { selection } = store
  const key = ++generation
  return () => here() && selection === store.selection && key === generation
}
async function preview() {
  const current = begin()
  busy.value = true
  result.value = undefined
  plan.value = undefined
  try {
    const reply = await pilot.previewPullRequest(props.pr.id)
    if (current()) plan.value = reply
  } catch {
    if (current()) plan.value = { reason: 'unavailable' }
  } finally {
    if (current()) busy.value = false
  }
}

async function refresh(id: string, reply: PrOutcome, current: () => boolean) {
  if ('reason' in reply || !reply.started.length) return
  await store.load()
  if (current() && props.pr.stage !== 'in-development' && store.selected?.id === id) {
    await change({ kind: 'stage', id, stage: 'in-development' })
  }
}
async function start(batch: PrBatch) {
  if (busy.value || props.pr.id !== batch.binding.id) return
  const current = begin()
  busy.value = true
  try {
    if (!options.value) return
    const reply = await pilot.startPullRequest({
      ...batch,
      binding: { ...batch.binding },
      optionsRevision: options.value.revision
    })
    if (!current()) return
    result.value = reply
    await refresh(batch.binding.id, reply, current)
  } catch {
    if (current()) result.value = { reason: 'unavailable' }
  } finally {
    if (current()) {
      plan.value = undefined
      busy.value = false
    }
  }
}
const notices = computed(() => {
  const outcome = result.value
  if (!outcome) return []
  if ('reason' in outcome) return [m.value[outcome.reason]]
  return [
    ...outcome.started.map((path) => m.value.started + ' · ' + path),
    ...(outcome.unlinked ?? []).map((path) => m.value.unlinked + ' · ' + path),
    ...(outcome.held ?? []).map(({ path, reason }) => t.value.autopilot.tickets.refused[reason] + ' · ' + path),
    ...outcome.failed.map((path) => m.value.failed + ' · ' + path)
  ]
})
</script>
<template>
  <section>
    <h3>{{ t.autopilot.name }}</h3>
    <PrOptionsEditor
      :key="store.selection + ':' + pr.id + pr.contextId"
      :pr="pr"
      :busy="busy"
      @updated="updated"
      @prepare="emit('prepare', $event)"
    />
    <p v-if="!pr.tickets.length">{{ m.empty }}</p>
    <button v-else class="button" :disabled="busy || !policy" @click="preview">{{ m.preview }}</button>

    <p v-if="plan && 'reason' in plan" role="status">{{ m[plan.reason] }}</p>
    <PrAutomationPlan v-else-if="plan && policy" :plan="plan" :options="policy" :busy="busy" @start="start" />
    <div role="status"><p v-for="line in notices" :key="line">{{ line }}</p></div>
    <PrProblem :reason="problem" />
    <p v-for="run in runs" :key="run.ticket + run.start">{{ run.title || run.ticket }} · {{ wordOf(run) }}</p>
  </section>
</template>
<style scoped>
section {
  overflow-wrap: anywhere;
}
</style>
