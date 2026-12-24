<script setup lang="ts">
/** Ein Pull Request zum Lesen: Stand, laufende Sessions, Beschreibung mit Tickets, Änderungen, Prüfungen und Diskussion. Von hier beginnt eine Session dazu. */
import { computed, ref, watch } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote-pulls'
import AppIcon from '../../components/ui/AppIcon.vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useConnection } from '../composables/use-connection'
import { usePull } from '../composables/use-pull'
import { usePullSessions } from '../composables/use-pull-sessions'
import { useRemoteText } from '../composables/use-remote-text'
import { ciOf, stateWords } from '../pull-words'
import PullChanges from './PullChanges.vue'
import PullChecks from './PullChecks.vue'
import PullDiscussion from './PullDiscussion.vue'
import PullOverview from './PullOverview.vue'
import PullSessions from './PullSessions.vue'

const props = defineProps<{
  /** Die Zeile der Liste; sie steht da, bis die Einzelheiten geladen sind, und auch ohne sie. */
  pull: RemotePull
  /** Die Liste der Sessions; ohne ist die erste noch unterwegs. */
  rows: RemoteRow[] | undefined
}>()
const emit = defineEmits<{
  back: []
  gone: []
  ci: [ci: NonNullable<RemotePull['ci']>]
  open: [row: RemoteRow]
  /** Eine Session dazu beginnen, im Projekt mit dieser Kennung. */
  start: [project: string]
}>()
const t = useRemoteText()
const messages = usePrMessages()
const { online } = useConnection()
const { sessions, noWorktree, startIn } = usePullSessions(props.pull.id, () => props.rows)
const { answer, loading, failed, load } = usePull(props.pull.id, () => emit('gone'))

const tabs = ['overview', 'changes', 'checks', 'discussion'] as const
type PullTab = (typeof tabs)[number]
const tab = ref<PullTab>('overview')
const { pullRequests } = messages.value
const tabWord = (name: PullTab): string => (name === 'checks' ? pullRequests.checks : pullRequests.tabs[name])
const row = computed(() => answer.value?.row ?? props.pull)
const view = computed(() => answer.value?.view)
const checked = computed(() => ciOf(view.value?.checks))
// Die Liste zeigt danach dasselbe Wort.
watch(answer, () => {
  if (checked.value) emit('ci', checked.value)
})
const states = computed(() => {
  const ci = checked.value ?? row.value.ci
  return stateWords({ ...row.value, ...(ci && { ci }) }, messages.value.pullRequests, t.value.pulls)
})
const problem = computed(() => {
  if (failed.value) return t.value.pulls.unread
  return view.value?.problem && t.value.pulls.problem[view.value.problem]
})
</script>

<template>
  <article>
    <header class="top sub">
      <button type="button" class="icon-button back" :aria-label="t.back" @click="$emit('back')">
        <AppIcon name="back" />
      </button>
      <h1>{{ row.title }}</h1>
    </header>
    <p class="state">
      <span v-if="row.number !== undefined">#{{ row.number }}</span>
      <span v-for="word in states" :key="word.text" :class="{ bad: word.bad }">{{ word.text }}</span>
      <span v-if="noWorktree">{{ t.pulls.noWorktree }}</span>
    </p>
    <div class="pull-tabs" role="tablist">
      <button
        v-for="name in tabs"
        :key="name"
        type="button"
        role="tab"
        :aria-selected="tab === name"
        @click="tab = name"
      >
        {{ tabWord(name) }}
      </button>
    </div>
    <div v-if="problem" class="notice problem" role="status">
      <span>{{ problem }}</span>
      <button type="button" class="button" :disabled="loading" @click="load">{{ t.retry }}</button>
    </div>
    <div :key="tab" class="scroll" role="tabpanel" tabindex="0" :aria-label="tabWord(tab)">
      <PullSessions v-if="tab === 'overview' && sessions.length" :sessions="sessions" @open="$emit('open', $event)" />
      <p v-if="!view && loading" class="empty" role="status">{{ t.loading }}</p>
      <template v-else-if="view">
        <PullOverview v-if="tab === 'overview'" :view="view" :project="row.project" />
        <PullChanges v-else-if="tab === 'changes'" :files="view.files" />
        <PullChecks v-else-if="tab === 'checks'" :checks="view.checks" />
        <PullDiscussion v-else :comments="view.comments" />
      </template>
    </div>
    <div v-if="startIn" class="dock">
      <button type="button" class="button primary start" :disabled="!online" @click="$emit('start', startIn)">
        <AppIcon name="plus" />{{ t.pulls.start }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.state {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 2px 14px;
  margin: 0;
  padding: 10px 16px 6px;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}

.bad {
  color: var(--red);
}

.pull-tabs {
  display: flex;
  flex: none;
  padding: 0 8px;
  border-bottom: 1px solid var(--line);
}

.pull-tabs button {
  flex: 1 1 auto;
  min-height: 44px;
  padding: 0 4px;
  color: var(--muted);
  font-size: var(--text-m);
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}

.pull-tabs button[aria-selected='true'] {
  color: var(--text);
  font-weight: 650;
  border-bottom-color: var(--accent);
}

.pull-tabs button:focus-visible {
  outline-offset: -2px;
}

.start {
  flex: 1;
}

.problem {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}
</style>
