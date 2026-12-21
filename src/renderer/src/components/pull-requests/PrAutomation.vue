<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import type { PrPreview, PrOutcome } from '../../../../shared/autopilot/pull-request'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useAutopilotStore } from '../../stores/autopilot'

const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const pilot = useAutopilotStore()
const t = useMessages()
const m = computed(() => t.value.autopilot.pr)
const modes = ['manual', 'assisted', 'automatic', 'review'] as const
const mode = ref<(typeof modes)[number]>('assisted')
const busy = ref(false)
const parallel = ref(1)
const minutes = ref(15)
const validBudget = computed(() => Number.isInteger(minutes.value) && minutes.value >= 1 && minutes.value <= 120)
const plan = ref<PrPreview>()
const result = ref<PrOutcome>()
const selected = ref<string[]>([])
const runs = computed(() => pilot.view?.runs.filter((run) => run.pullRequest?.id === props.pr.id) ?? [])
const limit = computed(() =>
  Math.min(mode.value === 'manual' ? 1 : parallel.value, plan.value && 'free' in plan.value ? plan.value.free : 0)
)
let generation = 0
watch(
  () => props.pr.id,
  () => {
    generation++
    plan.value = undefined
    result.value = undefined
    selected.value = []
    mode.value = 'assisted'
    parallel.value = 1
    minutes.value = 15
    busy.value = false
  }
)
watch([mode, parallel], () => {
  selected.value = []
})

async function preview() {
  const key = ++generation
  busy.value = true
  result.value = undefined
  selected.value = []
  try {
    const reply = await api.autopilot.prPreview({ id: props.pr.id })
    if (key === generation) {
      plan.value = reply
      parallel.value = 'free' in reply ? Math.max(1, reply.free) : 1
    }
  } catch {
    if (key === generation) plan.value = { reason: 'unavailable' }
  } finally {
    if (key === generation) busy.value = false
  }
}

async function start() {
  if (!plan.value || 'reason' in plan.value || mode.value === 'assisted' || busy.value) return
  const { binding, tickets } = plan.value
  const batch = tickets
    .filter((t) => t.eligible && selected.value.includes(t.path))
    .map(({ path, hash }) => ({ path, hash }))
  if (batch.length === 0 || batch.length > limit.value || !validBudget.value) return
  const key = ++generation
  busy.value = true
  try {
    const reply = await api.autopilot.prStart({
      binding,
      tickets: batch,
      parallel: limit.value,
      startMinutes: minutes.value
    })
    if (key !== generation) return
    result.value = reply
    if ('started' in reply && reply.started.length) await store.load()
    if (
      'started' in reply &&
      reply.started.length &&
      props.pr.stage !== 'in-development' &&
      store.selected?.id === binding.id
    ) {
      await store.change({ kind: 'stage', id: binding.id, stage: 'in-development' })
    }
  } catch {
    if (key === generation) result.value = { reason: 'unavailable' }
  } finally {
    if (key === generation) {
      plan.value = undefined
      busy.value = false
    }
  }
}
</script>
<template>
  <section>
    <h3>{{ t.autopilot.name }}</h3>
    <p v-if="!pr.tickets.length">{{ m.empty }}</p>
    <button v-else class="button" :disabled="busy" @click="preview">{{ m.preview }}</button>
    <template v-if="plan">
      <p v-if="'reason' in plan" role="status">{{ m[plan.reason] }}</p>
      <template v-else>
        <p>{{ plan.binding.branch }} · {{ plan.binding.head.slice(0, 8) }} · {{ m.free }} {{ plan.free }}</p>
        <label
          >{{ m.mode }}
          <select v-model="mode" :disabled="busy">
            <option v-for="name in modes" :key="name" :value="name">{{ m[name] }}</option>
          </select></label
        >
        <div v-if="mode !== 'assisted' && plan.free" class="budgets">
          <label v-if="mode !== 'manual'"
            >{{ m.parallel }}
            <select :disabled="busy" v-model="parallel">
              <option v-for="n in plan.free" :key="n" :value="n">{{ n }}</option>
            </select></label
          >
          <label
            >{{ m.startMinutes }} <input type="number" min="1" max="120" v-model.number="minutes" :disabled="busy"
          /></label>
        </div>
        <p v-if="!plan.free">{{ m.capacity }}</p>
        <label v-for="ticket in plan.tickets" :key="ticket.path" class="candidate">
          <input
            v-model="selected"
            type="checkbox"
            :value="ticket.path"
            :disabled="
              busy ||
              mode === 'assisted' ||
              !ticket.eligible ||
              (!selected.includes(ticket.path) && selected.length >= limit)
            "
          />
          <span>{{ ticket.title }}<small v-if="ticket.path !== ticket.title">{{ ticket.path }}</small></span
          ><span v-if="!ticket.eligible">{{ m.held }}</span>
        </label>
        <p v-if="mode === 'assisted'">{{ m.previewOnly }}</p>
        <template v-else>
          <p v-if="mode === 'review'">{{ m.separation }}</p>
          <button
            class="button"
            :disabled="busy || !selected.length || !validBudget || selected.length > limit"
            @click="start"
          >
            {{ mode === 'manual' ? m.single : m.start }} ({{ selected.length }})
          </button>
        </template>
      </template>
    </template>
    <div v-if="result" role="status">
      <p v-if="'reason' in result">{{ m[result.reason] }}</p>
      <template v-else>
        <p v-for="path in result.started" :key="path">{{ m.started }} · {{ path }}</p>
        <p v-for="path in result.unlinked" :key="'unlinked-' + path">{{ m.unlinked }} · {{ path }}</p>
        <p v-for="path in result.failed" :key="path">{{ m.failed }} · {{ path }}</p>
      </template>
    </div>
    <p v-for="run in runs" :key="run.ticket + run.start">
      {{ run.title || run.ticket }} · {{ t.status.autopilotRun[run.result] }}
    </p>
  </section>
</template>
<style scoped>
.budgets {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 10px 0;
}
.budgets input {
  width: 7em;
}
.candidate {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--line);
  overflow-wrap: anywhere;
}
small {
  display: block;
  color: var(--muted);
  font-size: 12px;
}
section {
  overflow-wrap: anywhere;
}
</style>
