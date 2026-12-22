<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { useWorkContextEventsStore } from '../../stores/work-context-events'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useSessionsStore } from '../../stores/sessions'
import { useRepositoryState } from '../../composables/use-repository-state'
import { useRightSidebarStore } from '../../stores/right-sidebar'
import { useGitCenterMessages } from '../../composables/use-git-center-messages'
import { usePluginStates } from '../../composables/use-plugin-states'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { nameOf } from '../../pull-requests/list'
import { titleOf } from '../../sessions/status'
import { providerName, providerOf } from '../../sessions/session-identity'
import { provenance, fileSessions } from '../../git-bar/center-health'
const props = defineProps<{ hash: string; file?: string | undefined }>()
const messages = useGitCenterMessages()
const c = computed(() => messages.value.gitCenter)
const attribution = computed(() => (props.hash ? c.value.unattributed : props.file))
const contexts = useWorkContextsStore()
const events = useWorkContextEventsStore()
const requests = usePullRequestsStore()
const sessions = useSessionsStore()
const { worktrees } = useRepositoryState()
const sidebar = useRightSidebarStore()
const actions = useSidebarActions()
const { running } = usePluginStates()
const busy = ref(false)
const partial = ref(false)
const available = computed(() => running.value.has('pull-requests'))
const facts = computed(() => contexts.contexts.flatMap((ctx) => events.facts[ctx.id]?.facts ?? []))
const links = computed(() =>
  provenance(props.hash, facts.value, available.value ? requests.items : [], worktrees.value)
)
const sections = computed(() => [
  { label: c.value.recorded, ids: links.value.sessions },
  { label: c.value.contextOnly, ids: links.value.related },
  { label: c.value.fileEvidence + ' · ' + props.file, ids: fileSessions(props.file, facts.value) }
])
const known = computed(() => new Map((sessions.sessions ?? []).map((session) => [String(session.id), session])))
function sessionName(id: string) {
  const session = known.value.get(id)
  return session
    ? [titleOf(session), providerName(providerOf(session), messages.value.providerSettings)].join(' · ')
    : id
}
function showSession(id: string) {
  const session = known.value.get(id)
  if (session) sidebar.showSession(session)
}
let alive = true
onBeforeUnmount(() => {
  alive = false
})
async function readEvidence() {
  const list = contexts.loaded ? contexts.contexts : await contexts.load()
  partial.value = !list
  for (const ctx of list ?? []) {
    if (!alive) return
    if (!events.facts[ctx.id]) await events.load(ctx.id)
    if (!events.facts[ctx.id]) partial.value = true
  }
}
async function load(event: Event) {
  if (busy.value || !(event.target instanceof HTMLDetailsElement) || !event.target.open) return
  busy.value = true
  try {
    if (available.value && !requests.snapshot && !requests.loading) await requests.load()
    await readEvidence()
  } catch {
    partial.value = true
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <details class="origins" @toggle="load">
    <summary>{{ c.provenance }}</summary>
    <p v-if="busy" role="status">{{ messages.gitBar.loading }}</p>
    <p v-else-if="!links.sessions.length">{{ attribution }}</p>
    <p v-if="partial">{{ c.partialEvidence }}</p>
    <template v-for="section in sections" :key="section.label">
      <small v-if="section.ids.length">{{ section.label }}</small>
      <button v-for="id in section.ids" :key="id" class="row" :disabled="!known.has(id)" @click="showSession(id)">
        {{ sessionName(id) }}
      </button>
    </template>
    <button class="row" v-for="id in links.contexts" :key="id" @click="actions.openWorkContext(id)">
      {{ contexts.contexts.find((ctx) => ctx.id === id)?.title ?? id }}
    </button>
    <div v-for="pr in links.linked" :key="pr.id">
      <strong>{{ nameOf(pr) }}</strong>
      <button v-for="path in pr.tickets" :key="path" class="row" @click="actions.openTicket(path)">{{ path }}</button>
    </div>
    <small v-for="tree in links.trees" :key="tree.path">{{ c.trees }} · {{ tree.path }}</small>
  </details>
</template>
<style scoped>
.origins {
  padding: 0 12px 6px;
  overflow-wrap: anywhere;
}
.origins summary,
.origins .row {
  padding: 6px 0;
}
.origins p {
  margin: 4px 0;
  color: var(--muted);
}
</style>
