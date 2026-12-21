<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import PrFinding from './PrFinding.vue'
import PrApproval from './PrApproval.vue'
import PrNotes from './PrNotes.vue'
import PrEvidence from './PrEvidence.vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { active, nameOf } from '../../pull-requests/list'

const props = defineProps<{ pr: PullRequest }>()
const emit = defineEmits<{ prepare: [text: string] }>()
const store = usePullRequestsStore()
const workflow = useWorkflowStateStore()
const t = useMessages()
const m = computed(() => t.value.pullRequests)
const inspection = computed(() => store.inspection)

const head = computed(() => inspection.value?.head ?? props.pr.github?.head ?? '')
const notes = computed(() => props.pr.notes)
const unresolved = computed(() => notes.value.filter((n) => !n.resolved).length)
const selected = ref<number[]>([])
const mode = ref<'product' | 'design' | 'code'>('product')
const template = ref<'reviewPrompt' | 'fixPrompt' | 'describePrompt'>('reviewPrompt')
const index = ref(0)
const criteria = computed(() =>
  workflow.tickets
    .filter((ticket) => props.pr.tickets.includes(ticket.path))
    .flatMap((ticket) =>
      ticket.criteria.map((c) => ({ path: ticket.path, label: c.label, expectation: c.plan?.expectation }))
    )
)
const current = computed(() => criteria.value[index.value])
const key = computed(() =>
  JSON.stringify([props.pr.id, head.value, store.tab, current.value?.path, current.value?.label, mode.value])
)
watch(
  () => props.pr.notes,
  () => {
    selected.value = []
  }
)
function prepare() {
  const request = [
    m.value[template.value],
    nameOf(props.pr),
    props.pr.branch + ' → ' + props.pr.base,
    head.value,
    inspection.value?.base,
    ...selected.value
      .map((i) => notes.value[i])
      .filter(Boolean)
      .map((n) => n?.head + ' · ' + n?.text)
  ]
  emit('prepare', request.filter(Boolean).join('\n'))
}
</script>
<template>
  <template v-if="store.tab === 'review'">
    <div class="pr-row">
      <h2>{{ m.reviewTitle }}</h2>
      <select v-model="mode" :aria-label="m.reviewTitle">
        <option v-for="(label, value) in m.modes" :key="value" :value="value">{{ label }}</option>
      </select>
    </div>
    <p><code>{{ head }}</code> · {{ m.unresolved }} · {{ unresolved }}</p>
    <div class="pr-panel" v-if="current">
      <div class="pr-row">
        <button class="button" :disabled="index === 0" @click="index--">{{ m.previous }}</button>
        <span>{{ index + 1 }} / {{ criteria.length }}</span>
        <button class="button" :disabled="index + 1 === criteria.length" @click="index++">{{ m.next }}</button>
      </div>
      <p class="pr-muted">{{ current.path }}</p>
      <strong>{{ current.label }}</strong>
      <p v-if="current.expectation">{{ m.expected }} · {{ current.expectation }}</p>
    </div>
    <p v-else>{{ m.noPlan }}</p>
    <PrEvidence :mode="mode" />
  </template>
  <template v-if="store.tab === 'discussion'">
    <h2>{{ m.remote }}</h2>
    <p v-for="(text, i) in inspection?.comments" :key="i" class="body">{{ text }}</p>
    <p v-if="!inspection?.comments.length">{{ m.noNotes }}</p>
  </template>
  <h2>{{ store.tab === 'history' ? m.history : m.notes }}</h2>
  <PrFinding
    v-if="store.tab !== 'history' && active(pr)"
    :key="key"
    :pr="pr"
    :draft-key="key"
    :mode="mode"
    :head="head"
    :criterion="current"
  />
  <PrNotes v-model="selected" :pr="pr" :head="head" />
  <template v-if="active(pr) && store.tab !== 'history'">
    <div class="pr-row">
      <select v-model="template" :aria-label="m.template">
        <option value="reviewPrompt">{{ m.agent }}</option>
        <option value="fixPrompt">{{ m.correction }}</option>
        <option value="describePrompt">{{ m.summary }}</option>
      </select>
      <button class="button" @click="prepare">{{ m.prepare }}</button>
    </div>
    <PrApproval v-if="store.tab === 'review' && inspection" :pr="pr" :inspection="inspection" />
  </template>
</template>
<style scoped>
.body {
  white-space: pre-wrap;
}
</style>
