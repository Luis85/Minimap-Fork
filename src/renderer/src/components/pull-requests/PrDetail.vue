<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { prStages, type PullRequest } from '../../../../shared/pull-requests'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useMessages } from '../../composables/use-i18n'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { active, nameOf, dependencies } from '../../pull-requests/list'
import PrAutomation from './PrAutomation.vue'
import PrDependencies from './PrDependencies.vue'
import PrRemote from './PrRemote.vue'
import PrSessionHistory from './PrSessionHistory.vue'
import PrComposer from './PrComposer.vue'
import PrReview from './PrReview.vue'
import PrIntegration from './PrIntegration.vue'

const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const contexts = useWorkContextsStore()
const workflow = useWorkflowStateStore()
const actions = useSidebarActions()
const t = useMessages()
const m = computed(() => t.value.pullRequests)
const tabs = ['overview', 'development', 'changes', 'discussion', 'review', 'history'] as const
const prompt = ref('')
const editing = ref(false)
const source = ref('')
const title = ref('')
const tickets = ref('')
const selected = ref('')
const stack = computed(() => dependencies(store.items, props.pr))
const context = computed(() => contexts.contexts.find((c) => c.id === props.pr.contextId))
const paths = computed(() =>
  props.pr.tickets.map((path) => ({ path, ticket: workflow.tickets.find((t) => t.path === path) }))
)
const busy = computed(() => store.saving || store.loading)
const focusReview = ref<HTMLElement>()
watch(
  () => props.pr.contextId,
  (id) => {
    selected.value = id ?? ''
  },
  { immediate: true }
)
function edit() {
  title.value = props.pr.title
  source.value = props.pr.description
  tickets.value = props.pr.tickets.join('\n')
  editing.value = true
}
async function save() {
  if (
    await store.change({
      kind: 'edit',
      id: props.pr.id,
      title: title.value.trim(),
      description: source.value,
      tickets: [
        ...new Set(
          tickets.value
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        )
      ]
    })
  )
    editing.value = false
}
function stageChange(event: Event) {
  const el = event.target
  if (!(el instanceof HTMLSelectElement)) return
  const stage = prStages.find((s) => s === el.value)
  el.value = props.pr.stage ?? ''
  if (stage) void store.change({ kind: 'stage', id: props.pr.id, stage })
}
async function prepare(text: string) {
  prompt.value = ''
  await nextTick()
  prompt.value = text
}
async function switchTab(tab: (typeof tabs)[number]) {
  store.tab = tab
  if (tab === 'review') {
    await nextTick()
    focusReview.value?.focus({ preventScroll: true })
  }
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
      @click="store.change({ kind: 'favorite', id: pr.id })"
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
    <code>{{ pr.branch ?? m.unknown }} → {{ pr.base ?? m.unknown }}</code>
    <span>{{ pr.owner || pr.github?.author || m.unassigned }}</span>
    <span>{{ pr.github?.repository ?? m.unpublished }}</span>
    <button v-if="context" class="button quiet" @click="actions.openWorkContext(context.id)">
      {{ context.title }}
    </button>
  </div>
  <nav class="pr-row" :aria-label="m.title">
    <button
      v-for="tab in tabs"
      :key="tab"
      class="button quiet"
      :aria-current="store.tab === tab ? 'page' : undefined"
      @click="switchTab(tab)"
    >
      {{ m.tabs[tab] }}
    </button>
  </nav>
  <p v-if="store.inspecting" role="status">{{ m.loading }}</p>
  <p v-if="store.inspectionProblem" class="pr-warning" role="alert">{{ m.errors[store.inspectionProblem] }}</p>
  <section v-if="store.tab === 'overview'">
    <div class="pr-row">
      <h2>{{ m.description }}</h2>
      <button v-if="pr.local && active(pr) && !editing" class="button quiet" @click="edit">{{ m.change }}</button>
    </div>
    <form v-if="editing" @submit.prevent="save">
      <label>{{ m.name }}<input required maxlength="512" v-model="title" /></label>
      <label>{{ m.description }}<textarea rows="8" maxlength="100000" v-model="source" /></label>
      <label>{{ m.tickets }}<textarea rows="3" v-model="tickets" /></label>
      <button class="button primary" :disabled="busy || !title.trim()">{{ m.save }}</button>
      <button type="button" class="button" @click="editing = false">{{ m.cancel }}</button>
    </form>
    <p v-else class="description">{{ pr.description || '–' }}</p>
    <p v-if="pr.blockers.length" class="pr-warning">{{ m.blocked }} · {{ pr.blockers.join(', ') }}</p>
    <p v-if="stack.ambiguous" class="pr-warning">{{ m.cycle }}</p>
    <button class="button quiet" v-if="stack.parent" @click="store.open(stack.parent.id)">
      {{ m.parent }} · {{ nameOf(stack.parent) }}
    </button>
    <details v-if="stack.children.length">
      <summary>{{ m.children }} · {{ stack.children.length }}</summary>
      <button class="pr-entry" v-for="p in stack.children" :key="p.id" @click="store.open(p.id)">
        {{ nameOf(p) }}
      </button>
    </details>
    <div class="pr-row">
      <label
        >{{ m.context }}
        <select v-model="selected">
          <option value="">{{ m.notAssigned }}</option>
          <option v-if="pr.contextId && !context" :value="pr.contextId">{{ pr.contextId }}</option>
          <option v-for="c in contexts.contexts" :key="c.id" :value="c.id">{{ c.title }}</option>
        </select>
      </label>
      <button
        class="button"
        :disabled="busy || selected === (pr.contextId ?? '')"
        @click="store.change({ kind: 'assign', id: pr.id, contextId: selected || null })"
      >
        {{ m.assign }}
      </button>
    </div>
    <PrDependencies v-if="pr.local && active(pr)" :pr="pr" />
    <PrIntegration :pr="pr" />
  </section>
  <section v-else-if="store.tab === 'development'">
    <h2>{{ m.worktree }}</h2>
    <button class="button quiet" v-if="pr.worktree" @click="actions.openWorktree(pr.worktree)">{{ pr.worktree }}</button
    ><span v-else>{{ m.unavailable }}</span>
    <h2>{{ m.reviewPlan }} · {{ paths.length }}</h2>
    <div v-for="{ path, ticket } in paths" :key="path">
      <button class="pr-entry" v-if="ticket" @click="actions.openTicket(ticket.path)">
        {{ ticket.title }}<small>{{ path }} · {{ ticket.stage || ticket.status }}</small>
      </button>
      <span v-else>{{ path }}</span>
    </div>
    <PrAutomation v-if="active(pr)" :pr="pr" />
  </section>
  <section v-else-if="store.tab === 'changes'">
    <h2>{{ m.commits }}</h2>
    <template v-if="store.inspection">
      <code>{{ store.inspection.head }} → {{ store.inspection.base }}</code>
      <p>{{ store.inspection.dirty ? m.dirty : m.clean }}</p>
      <p v-for="(commit, i) in store.inspection.commits" :key="i">{{ commit }}</p>
      <h2>{{ m.changes }}</h2>
      <pre>{{ store.inspection.diff || m.emptyDiff }}</pre>
    </template>
    <p v-else>{{ m.unavailable }}</p>
  </section>
  <section v-else ref="focusReview" tabindex="-1">
    <PrSessionHistory v-if="store.tab === 'history'" :pr="pr" />
    <PrRemote v-if="store.tab === 'discussion'" :pr="pr" />
    <PrReview :pr="pr" @prepare="prepare" />
  </section>
  <PrComposer v-if="active(pr)" :pr="pr" :prompt="prompt" @created="store.load()" />
</template>
<style scoped>
.meta {
  font-size: var(--text-s);
  margin: 12px 0;
}
nav {
  border-bottom: 1px solid var(--line);
  margin: 16px 0;
  gap: 3px;
}
nav button[aria-current] {
  color: var(--accent);
  border-bottom: 2px solid var(--accent);
  border-radius: 0;
}
.description {
  white-space: pre-wrap;
}
form label,
form input,
form textarea {
  display: block;
  width: 100%;
  margin-bottom: 10px;
}
@container (max-width:600px) {
  nav.pr-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  nav button {
    white-space: normal;
    padding: 5px;
  }
}
</style>
