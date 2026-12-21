<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { useMessages, currentLocale } from '../../composables/use-i18n'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import PrChecks from './PrChecks.vue'
import { passed } from '../../../../shared/pr-checks'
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
const verdict = ref<'accept' | 'question' | 'correction' | 'followUp' | 'skip'>('question')
const index = ref(0)

const status = ref<HTMLElement>()
const previousResult = ref('')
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
const line = computed({
  get: () => store.drafts.get('line:' + key.value) ?? '',
  set: (v: string) => store.drafts.set('line:' + key.value, v)
})
const draft = computed({
  get: () => store.drafts.get(key.value) ?? '',
  set: (v) => {
    store.drafts.set(key.value, v)
  }
})
const busy = computed(() => store.saving || store.loading)
const approved = computed(
  () => inspection.value && props.pr.approval === inspection.value.head + ':' + inspection.value.base
)
watch(head, () => {
  selected.value = []
  previousResult.value = ''
})
async function record() {
  const lines: string[] = []
  if (store.tab === 'review') {
    lines.push(m.value.modes[mode.value] + ' · ' + m.value[verdict.value])
    if (current.value) lines.push(current.value.path, current.value.label)
    if (inspection.value) lines.push(m.value.target + ' · ' + inspection.value.base)
  }
  if (line.value.trim()) lines.push(line.value)
  if (!draft.value.trim()) return
  lines.push(draft.value)
  const draftKey = key.value
  const text = draft.value
  const anchor = line.value
  const recordedHead = head.value
  if (
    await store.change({
      kind: 'note',
      id: props.pr.id,
      head: head.value,
      text: lines.join('\n'),
      resolved: store.tab === 'review' && ['accept', 'followUp'].includes(verdict.value)
    })
  ) {
    if (store.drafts.get(draftKey) === text) store.drafts.delete(draftKey)
    if (store.drafts.get('line:' + draftKey) === anchor) store.drafts.delete('line:' + draftKey)
    if (key.value !== draftKey) return
    previousResult.value = m.value.reviewed + ' · ' + recordedHead
    await nextTick()
    status.value?.focus()
  }
}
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
    <details v-if="mode === 'code' && inspection">
      <summary>{{ m.changes }}</summary>
      <pre>{{ inspection.diff || m.emptyDiff }}</pre>
    </details>
    <PrChecks :checks="inspection?.workflows ?? []" />
    <details open>
      <summary>{{ m.checks }}</summary>
      <p v-if="!inspection?.checks.length">{{ m.emptyChecks }}</p>
      <p v-for="(check, i) in inspection?.checks" :key="i">{{ check }}</p>
    </details>
  </template>
  <template v-if="store.tab === 'discussion'">
    <h2>{{ m.remote }}</h2>
    <p v-for="(text, i) in inspection?.comments" :key="i" class="body">{{ text }}</p>
    <p v-if="!inspection?.comments.length">{{ m.noNotes }}</p>
  </template>
  <h2>{{ store.tab === 'history' ? m.history : m.notes }}</h2>
  <form v-if="store.tab !== 'history' && active(pr)" @submit.prevent="record">
    <div class="pr-row">
      <select v-if="store.tab === 'review'" :aria-label="m.actual" v-model="verdict">
        <option v-for="v in ['accept', 'correction', 'question', 'followUp', 'skip'] as const" :key="v" :value="v">
          {{ m[v] }}
        </option>
      </select>
      <input v-model="line" :placeholder="m.line" :aria-label="m.line" />
    </div>
    <textarea
      v-model="draft"
      rows="3"
      :placeholder="store.tab === 'review' ? m.evidence : m.comment"
      :aria-label="m.comment"
      required
    />
    <div class="pr-row">
      <button class="button" :disabled="busy || !draft.trim() || !head">{{ m.save }}</button>
      <span ref="status" role="status" tabindex="-1">{{ previousResult }}</span>
    </div>
  </form>
  <p v-if="!notes.length">{{ m.noNotes }}</p>
  <div class="pr-panel" v-for="(note, i) in notes" :key="i">
    <div class="pr-row">
      <small
        >{{ new Date(note.createdAt).toLocaleString(currentLocale()) }} ·
        {{ note.resolved ? m.resolved : m.open }}</small
      >
      <span v-if="note.head !== head" class="pr-warning">{{ m.stale }}</span>
      <code>{{ note.head }}</code>
    </div>
    <p class="body">{{ note.text }}</p>
    <div v-if="active(pr) && store.tab !== 'history'" class="pr-row">
      <button
        class="button"
        v-if="!note.resolved"
        :disabled="busy"
        @click="store.change({ kind: 'resolve', id: pr.id, index: i })"
      >
        {{ m.resolve }}
      </button>
      <label><input v-model="selected" type="checkbox" :value="i" /> {{ m.handoff }}</label>
    </div>
  </div>
  <template v-if="active(pr) && store.tab !== 'history'">
    <div class="pr-row">
      <select v-model="template" :aria-label="m.template">
        <option value="reviewPrompt">{{ m.agent }}</option>
        <option value="fixPrompt">{{ m.correction }}</option>
        <option value="describePrompt">{{ m.summary }}</option>
      </select>
      <button class="button" @click="prepare">{{ m.prepare }}</button>
    </div>
    <template v-if="store.tab === 'review' && inspection">
      <p v-if="approved" role="status">{{ m.approved }} · {{ head }}</p>
      <button
        v-else
        class="button primary"
        :disabled="
          busy || !!unresolved || inspection.dirty || !!pr.blockers.length || !passed(inspection.workflows ?? [])
        "
        @click="store.change({ kind: 'approve', id: pr.id, head, base: inspection.base })"
      >
        {{ m.approve }}
      </button>
    </template></template
  >
</template>
<style scoped>
textarea {
  width: 100%;
  margin-block: 8px;
  resize: vertical;
}
.body {
  white-space: pre-wrap;
}
</style>
